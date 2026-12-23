import { query } from '../../config/db.js'

/**
 * Lista los barberos de una sede con conteos agregados en una sola consulta (evita N+1).
 */
export async function listBarbersByBranch(branchId, { includeInactive = false } = {}) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.branch_id,
       u.full_name,
       u.email,
       u.phone,
       u.is_active,
       u.created_at,
       COALESCE(sc.schedules_count, 0)::int AS schedules_count,
       COALESCE(to_cnt.upcoming_time_off_count, 0)::int AS upcoming_time_off_count
     FROM users u
     LEFT JOIN (
       SELECT barber_id, COUNT(*)::int AS schedules_count
       FROM barber_schedules
       WHERE branch_id = $1 AND is_active = TRUE
       GROUP BY barber_id
     ) sc ON sc.barber_id = u.id
     LEFT JOIN (
       SELECT barber_id, COUNT(*)::int AS upcoming_time_off_count
       FROM barber_time_off
       WHERE branch_id = $1 AND end_at >= NOW()
       GROUP BY barber_id
     ) to_cnt ON to_cnt.barber_id = u.id
     WHERE u.branch_id = $1
       AND u.role = 'barber'
       AND ($2::boolean = TRUE OR u.is_active = TRUE)
     ORDER BY u.is_active DESC, u.full_name ASC`,
    [branchId, includeInactive]
  )
  return rows
}

export async function findBarberById(branchId, barberId) {
  const { rows } = await query(
    `SELECT id, branch_id, full_name, email, phone, is_active, created_at
     FROM users
     WHERE branch_id = $1 AND id = $2 AND role = 'barber'
     LIMIT 1`,
    [branchId, barberId]
  )
  return rows[0] ?? null
}

export async function findUserByEmail(email) {
  const { rows } = await query(
    'SELECT id FROM users WHERE email = $1 LIMIT 1',
    [email]
  )
  return rows[0] ?? null
}

export async function createBarber({ branchId, fullName, email, phone, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5, 'barber')
     RETURNING id, branch_id, full_name, email, phone, is_active, created_at`,
    [branchId, fullName, email, phone || null, passwordHash]
  )
  return {
    ...rows[0],
    schedules_count: 0,
    upcoming_time_off_count: 0,
  }
}

export async function updateBarberStatus(branchId, barberId, isActive) {
  const { rows } = await query(
    `UPDATE users
     SET is_active = $3, updated_at = NOW()
     WHERE branch_id = $1 AND id = $2 AND role = 'barber'
     RETURNING id, branch_id, full_name, email, phone, is_active, created_at`,
    [branchId, barberId, isActive]
  )
  return rows[0] ?? null
}

export async function listSchedulesByBarber(branchId, barberId) {
  const { rows } = await query(
    `SELECT id, branch_id, barber_id, day_of_week, start_time, end_time, is_active, created_at
     FROM barber_schedules
     WHERE branch_id = $1 AND barber_id = $2 AND is_active = TRUE
     ORDER BY day_of_week ASC, start_time ASC`,
    [branchId, barberId]
  )
  return rows
}

export async function hasOverlappingSchedule(branchId, barberId, dayOfWeek, startTime, endTime) {
  const { rows } = await query(
    `SELECT 1
     FROM barber_schedules
     WHERE branch_id = $1
       AND barber_id = $2
       AND day_of_week = $3
       AND is_active = TRUE
       AND start_time < $5::time
       AND end_time > $4::time
     LIMIT 1`,
    [branchId, barberId, dayOfWeek, startTime, endTime]
  )
  return rows.length > 0
}

export async function createSchedule({ branchId, barberId, dayOfWeek, startTime, endTime }) {
  const { rows } = await query(
    `INSERT INTO barber_schedules (branch_id, barber_id, day_of_week, start_time, end_time)
     VALUES ($1, $2, $3, $4::time, $5::time)
     RETURNING id, branch_id, barber_id, day_of_week, start_time, end_time, is_active, created_at`,
    [branchId, barberId, dayOfWeek, startTime, endTime]
  )
  return rows[0]
}

export async function deleteSchedule(branchId, barberId, scheduleId) {
  const { rows } = await query(
    `DELETE FROM barber_schedules
     WHERE branch_id = $1 AND barber_id = $2 AND id = $3
     RETURNING id`,
    [branchId, barberId, scheduleId]
  )
  return rows[0] ?? null
}

export async function listTimeOffByBarber(branchId, barberId) {
  const { rows } = await query(
    `SELECT id, branch_id, barber_id, start_at, end_at, reason, created_at
     FROM barber_time_off
     WHERE branch_id = $1 AND barber_id = $2
     ORDER BY start_at ASC`,
    [branchId, barberId]
  )
  return rows
}

export async function hasOverlappingTimeOff(branchId, barberId, startAt, endAt) {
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

export async function createTimeOff({ branchId, barberId, startAt, endAt, reason }) {
  const { rows } = await query(
    `INSERT INTO barber_time_off (branch_id, barber_id, start_at, end_at, reason)
     VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5)
     RETURNING id, branch_id, barber_id, start_at, end_at, reason, created_at`,
    [branchId, barberId, startAt, endAt, reason]
  )
  return rows[0]
}

export async function deleteTimeOff(branchId, barberId, timeOffId) {
  const { rows } = await query(
    `DELETE FROM barber_time_off
     WHERE branch_id = $1 AND barber_id = $2 AND id = $3
     RETURNING id`,
    [branchId, barberId, timeOffId]
  )
  return rows[0] ?? null
}
