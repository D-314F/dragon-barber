import { query } from '../../config/db.js'

export async function findBranchTimezone(branchId) {
  const { rows } = await query(
    'SELECT timezone FROM branches WHERE id = $1 LIMIT 1',
    [branchId]
  )
  return rows[0]?.timezone ?? 'America/Bogota'
}

export async function listActiveServices(branchId) {
  const { rows } = await query(
    `SELECT id, branch_id, name, description, duration_minutes, price_cents
     FROM services
     WHERE branch_id = $1 AND is_active = TRUE
     ORDER BY name ASC`,
    [branchId]
  )
  return rows
}

export async function findActiveServiceById(branchId, serviceId) {
  const { rows } = await query(
    `SELECT id, branch_id, name, description, duration_minutes, price_cents
     FROM services
     WHERE branch_id = $1 AND id = $2 AND is_active = TRUE
     LIMIT 1`,
    [branchId, serviceId]
  )
  return rows[0] ?? null
}

export async function findActiveBarberById(branchId, barberId) {
  const { rows } = await query(
    `SELECT id, branch_id, full_name, email, phone
     FROM users
     WHERE branch_id = $1 AND id = $2 AND role = 'barber' AND is_active = TRUE
     LIMIT 1`,
    [branchId, barberId]
  )
  return rows[0] ?? null
}

export async function listBranchClients(branchId) {
  const { rows } = await query(
    `SELECT id, full_name, email, phone
     FROM users
     WHERE branch_id = $1 AND role = 'client' AND is_active = TRUE
     ORDER BY full_name ASC`,
    [branchId]
  )
  return rows
}

export async function findClientById(branchId, clientId) {
  const { rows } = await query(
    `SELECT id, full_name, email, phone
     FROM users
     WHERE branch_id = $1 AND id = $2 AND role = 'client' AND is_active = TRUE
     LIMIT 1`,
    [branchId, clientId]
  )
  return rows[0] ?? null
}

export async function findUserByEmail(email, db = { query }) {
  const { rows } = await db.query(
    'SELECT id, role, branch_id FROM users WHERE email = $1 LIMIT 1',
    [email]
  )
  return rows[0] ?? null
}

export async function createWalkInClient(db, { branchId, fullName, phone, email, passwordHash }) {
  const { rows } = await db.query(
    `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5, 'client')
     RETURNING id, full_name, email, phone`,
    [branchId, fullName, email, phone || null, passwordHash]
  )
  return rows[0]
}

/**
 * Obtiene los bloques horarios del barbero para una fecha local específica,
 * convertidos a TIMESTAMPTZ (UTC) según la zona horaria de la sede.
 */
export async function getScheduleWindowsForDate(branchId, barberId, dateStr, timezone) {
  const { rows } = await query(
    `SELECT
       (($3::date + s.start_time) AT TIME ZONE $4) AS start_at,
       (($3::date + s.end_time)   AT TIME ZONE $4) AS end_at
     FROM barber_schedules s
     WHERE s.branch_id = $1
       AND s.barber_id = $2
       AND s.day_of_week = EXTRACT(DOW FROM $3::date)::smallint
       AND s.is_active = TRUE
     ORDER BY s.start_time ASC`,
    [branchId, barberId, dateStr, timezone]
  )
  return rows
}

/**
 * Trae todos los intervalos ocupados (bloqueos + citas activas) en una sola consulta.
 */
export async function listBusyIntervalsForRange(
  branchId,
  barberId,
  rangeStart,
  rangeEnd,
  excludeAppointmentId = null
) {
  const { rows } = await query(
    `SELECT start_at, end_at
     FROM barber_time_off
     WHERE branch_id = $1
       AND barber_id = $2
       AND start_at < $4::timestamptz
       AND end_at > $3::timestamptz
     UNION ALL
     SELECT start_at, end_at
     FROM appointments
     WHERE branch_id = $1
       AND barber_id = $2
       AND status NOT IN ('cancelled', 'no_show')
       AND start_at < $4::timestamptz
       AND end_at > $3::timestamptz
       AND ($5::uuid IS NULL OR id <> $5::uuid)
     ORDER BY start_at ASC`,
    [branchId, barberId, rangeStart, rangeEnd, excludeAppointmentId]
  )
  return rows
}

/**
 * Verifica que [startAt, endAt) esté completamente dentro de un turno activo
 * del barbero en la fecha local correspondiente a la sede.
 */
export async function isWithinBarberSchedule(branchId, barberId, startAt, endAt, timezone) {
  const { rows } = await query(
    `SELECT 1
     FROM barber_schedules s
     WHERE s.branch_id = $1
       AND s.barber_id = $2
       AND s.is_active = TRUE
       AND s.day_of_week = EXTRACT(DOW FROM ($3::timestamptz AT TIME ZONE $5))::smallint
       AND (($3::timestamptz AT TIME ZONE $5)::date + s.start_time) AT TIME ZONE $5 <= $3::timestamptz
       AND (($3::timestamptz AT TIME ZONE $5)::date + s.end_time)   AT TIME ZONE $5 >= $4::timestamptz
     LIMIT 1`,
    [branchId, barberId, startAt, endAt, timezone]
  )
  return rows.length > 0
}

export async function hasTimeOffConflict(branchId, barberId, startAt, endAt) {
  const { rows } = await query(
    `SELECT 1
     FROM barber_time_off
     WHERE branch_id = $1
       AND barber_id = $2
       AND start_at < $4::timestamptz
       AND end_at > $3::timestamptz
     LIMIT 1`,
    [branchId, barberId, startAt, endAt]
  )
  return rows.length > 0
}

const APPOINTMENT_SELECT = `
  SELECT
    a.id,
    a.branch_id,
    a.client_id,
    c.full_name AS client_name,
    c.email     AS client_email,
    c.phone     AS client_phone,
    a.barber_id,
    b.full_name AS barber_name,
    a.service_id,
    s.name      AS service_name,
    s.duration_minutes,
    s.price_cents,
    a.start_at,
    a.end_at,
    a.status,
    a.source,
    a.notes,
    a.created_at,
    a.updated_at
  FROM appointments a
  INNER JOIN users c ON c.id = a.client_id
  INNER JOIN users b ON b.id = a.barber_id
  INNER JOIN services s ON s.id = a.service_id
`

export async function insertAppointment(
  db,
  { branchId, clientId, barberId, serviceId, startAt, endAt, status, source, notes }
) {
  const { rows } = await db.query(
    `INSERT INTO appointments
       (branch_id, client_id, barber_id, service_id, start_at, end_at, status, source, notes)
     VALUES ($1, $2, $3, $4, $5::timestamptz, $6::timestamptz, $7, $8, $9)
     RETURNING id`,
    [branchId, clientId, barberId, serviceId, startAt, endAt, status, source, notes]
  )
  return rows[0].id
}

export async function findAppointmentById(branchId, appointmentId, db = { query }) {
  const { rows } = await db.query(
    `${APPOINTMENT_SELECT}
     WHERE a.branch_id = $1 AND a.id = $2
     LIMIT 1`,
    [branchId, appointmentId]
  )
  return rows[0] ?? null
}

export async function listAppointments(
  branchId,
  { date, timezone, barberId, clientId, status } = {}
) {
  const conditions = ['a.branch_id = $1']
  const params = [branchId]

  if (date) {
    params.push(date, timezone)
    const dateIdx = params.length - 1
    const tzIdx = params.length
    conditions.push(
      `a.start_at >= ($${dateIdx}::date::timestamp AT TIME ZONE $${tzIdx})`,
      `a.start_at < (($${dateIdx}::date + 1)::timestamp AT TIME ZONE $${tzIdx})`
    )
  }

  if (barberId) {
    params.push(barberId)
    conditions.push(`a.barber_id = $${params.length}`)
  }

  if (clientId) {
    params.push(clientId)
    conditions.push(`a.client_id = $${params.length}`)
  }

  if (status) {
    params.push(status)
    conditions.push(`a.status = $${params.length}`)
  }

  const { rows } = await query(
    `${APPOINTMENT_SELECT}
     WHERE ${conditions.join(' AND ')}
     ORDER BY a.start_at ASC`,
    params
  )
  return rows
}

export async function updateAppointmentStatus(branchId, appointmentId, status) {
  const { rows } = await query(
    `UPDATE appointments
     SET status = $3, updated_at = NOW()
     WHERE branch_id = $1 AND id = $2
     RETURNING id`,
    [branchId, appointmentId, status]
  )
  return rows[0] ?? null
}

export async function rescheduleAppointment(branchId, appointmentId, startAt, endAt) {
  const { rows } = await query(
    `UPDATE appointments
     SET start_at = $3::timestamptz,
         end_at = $4::timestamptz,
         updated_at = NOW()
     WHERE branch_id = $1 AND id = $2
     RETURNING id`,
    [branchId, appointmentId, startAt, endAt]
  )
  return rows[0] ?? null
}
