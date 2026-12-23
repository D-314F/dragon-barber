import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { withTransaction } from '../../config/db.js'
import { AppError } from '../../middlewares/errorHandler.js'
import * as appointmentsRepo from './appointments.repository.js'

const SLOT_STEP_MINUTES = 15

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'in_progress', 'cancelled', 'no_show'],
  confirmed: ['in_progress', 'completed', 'cancelled', 'no_show'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  no_show: [],
}

function mapService(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    durationMinutes: row.duration_minutes,
    priceCents: row.price_cents,
  }
}

function mapClient(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
  }
}

function mapAppointment(row) {
  return {
    id: row.id,
    branchId: row.branch_id,
    clientId: row.client_id,
    clientName: row.client_name,
    clientEmail: row.client_email,
    clientPhone: row.client_phone,
    barberId: row.barber_id,
    barberName: row.barber_name,
    serviceId: row.service_id,
    serviceName: row.service_name,
    durationMinutes: row.duration_minutes,
    priceCents: row.price_cents,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    source: row.source,
    notes: row.notes,
    createdAt: row.created_at,
  }
}

function formatSlotLabel(date, timezone) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function assertIntervalValidAndFuture(startAtIso) {
  const startDate = new Date(startAtIso)
  if (Number.isNaN(startDate.getTime())) {
    throw new AppError('Fecha/hora de inicio inválida', 400, 'INVALID_DATE')
  }
  if (startDate.getTime() <= Date.now()) {
    throw new AppError('La cita debe programarse en una fecha y hora futura', 400, 'PAST_DATE')
  }
  return startDate
}

export async function listServices(actor) {
  const rows = await appointmentsRepo.listActiveServices(actor.branchId)
  return rows.map(mapService)
}

export async function listClients(actor) {
  const rows = await appointmentsRepo.listBranchClients(actor.branchId)
  return rows.map(mapClient)
}

export async function getAvailability(actor, { barberId, serviceId, date }) {
  const [timezone, barber, service] = await Promise.all([
    appointmentsRepo.findBranchTimezone(actor.branchId),
    appointmentsRepo.findActiveBarberById(actor.branchId, barberId),
    appointmentsRepo.findActiveServiceById(actor.branchId, serviceId),
  ])

  if (!barber) {
    throw new AppError('Barbero no encontrado o inactivo', 404, 'BARBER_NOT_FOUND')
  }
  if (!service) {
    throw new AppError('Servicio no encontrado o inactivo', 404, 'SERVICE_NOT_FOUND')
  }

  const windows = await appointmentsRepo.getScheduleWindowsForDate(
    actor.branchId,
    barberId,
    date,
    timezone
  )

  if (windows.length === 0) {
    return { date, timezone, durationMinutes: service.duration_minutes, slots: [] }
  }

  const minStart = windows[0].start_at
  const maxEnd = windows[windows.length - 1].end_at
  const busyIntervals = await appointmentsRepo.listBusyIntervalsForRange(
    actor.branchId,
    barberId,
    minStart,
    maxEnd
  )

  const busyMs = busyIntervals.map((item) => ({
    start: new Date(item.start_at).getTime(),
    end: new Date(item.end_at).getTime(),
  }))

  const durationMs = service.duration_minutes * 60 * 1000
  const stepMs = SLOT_STEP_MINUTES * 60 * 1000
  const nowMs = Date.now()
  const slots = []

  for (const windowItem of windows) {
    const windowStartMs = new Date(windowItem.start_at).getTime()
    const windowEndMs = new Date(windowItem.end_at).getTime()

    for (let cursor = windowStartMs; cursor + durationMs <= windowEndMs; cursor += stepMs) {
      if (cursor <= nowMs) continue

      const candidateEnd = cursor + durationMs
      const hasConflict = busyMs.some(
        (busy) => busy.start < candidateEnd && busy.end > cursor
      )
      if (hasConflict) continue

      const startDate = new Date(cursor)
      const endDate = new Date(candidateEnd)
      slots.push({
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
        label: formatSlotLabel(startDate, timezone),
      })
    }
  }

  return {
    date,
    timezone,
    durationMinutes: service.duration_minutes,
    slots,
  }
}

export async function listAppointments(actor, filters = {}) {
  const timezone = await appointmentsRepo.findBranchTimezone(actor.branchId)

  const scopedFilters = {
    date: filters.date,
    timezone,
    status: filters.status,
  }

  if (actor.role === 'client') {
    scopedFilters.clientId = actor.id
  } else if (actor.role === 'barber') {
    scopedFilters.barberId = actor.id
  } else if (filters.barberId) {
    scopedFilters.barberId = filters.barberId
  }

  const rows = await appointmentsRepo.listAppointments(actor.branchId, scopedFilters)
  return rows.map(mapAppointment)
}

export async function createAppointment(actor, input) {
  const startDate = assertIntervalValidAndFuture(input.startAt)

  const [timezone, barber, service] = await Promise.all([
    appointmentsRepo.findBranchTimezone(actor.branchId),
    appointmentsRepo.findActiveBarberById(actor.branchId, input.barberId),
    appointmentsRepo.findActiveServiceById(actor.branchId, input.serviceId),
  ])

  if (!barber) {
    throw new AppError('Barbero no encontrado o inactivo', 404, 'BARBER_NOT_FOUND')
  }
  if (!service) {
    throw new AppError('Servicio no encontrado o inactivo', 404, 'SERVICE_NOT_FOUND')
  }

  // Barbero solo puede crear citas manuales en su propia agenda
  if (actor.role === 'barber' && input.barberId !== actor.id) {
    throw new AppError('Solo puedes agendar citas en tu propia agenda', 403, 'FORBIDDEN')
  }

  const endDate = new Date(startDate.getTime() + service.duration_minutes * 60 * 1000)
  const startIso = startDate.toISOString()
  const endIso = endDate.toISOString()

  const withinSchedule = await appointmentsRepo.isWithinBarberSchedule(
    actor.branchId,
    input.barberId,
    startIso,
    endIso,
    timezone
  )
  if (!withinSchedule) {
    throw new AppError(
      'El horario seleccionado está fuera del turno laboral del barbero',
      409,
      'OUTSIDE_BARBER_SCHEDULE'
    )
  }

  const hasTimeOff = await appointmentsRepo.hasTimeOffConflict(
    actor.branchId,
    input.barberId,
    startIso,
    endIso
  )
  if (hasTimeOff) {
    throw new AppError(
      'El barbero tiene un descanso o bloqueo en ese horario',
      409,
      'BARBER_TIME_OFF'
    )
  }

  const isClient = actor.role === 'client'
  const source = isClient ? 'online' : 'manual'
  const initialStatus = isClient ? 'pending' : 'confirmed'

  const appointmentId = await withTransaction(async (client) => {
    let resolvedClientId = actor.id

    if (!isClient) {
      if (input.clientId) {
        const existingClient = await appointmentsRepo.findClientById(
          actor.branchId,
          input.clientId
        )
        if (!existingClient) {
          throw new AppError('Cliente no encontrado en esta sede', 404, 'CLIENT_NOT_FOUND')
        }
        resolvedClientId = existingClient.id
      } else if (input.walkInClient) {
        const email =
          input.walkInClient.email ||
          `walkin.${crypto.randomUUID()}@local.dragonbarber`
        const existingByEmail = await appointmentsRepo.findUserByEmail(email, client)
        if (existingByEmail) {
          resolvedClientId = existingByEmail.id
        } else {
          const randomPassword = crypto.randomBytes(24).toString('hex')
          const passwordHash = await bcrypt.hash(randomPassword, 10)
          const walkIn = await appointmentsRepo.createWalkInClient(client, {
            branchId: actor.branchId,
            fullName: input.walkInClient.fullName,
            phone: input.walkInClient.phone,
            email,
            passwordHash,
          })
          resolvedClientId = walkIn.id
        }
      } else {
        throw new AppError(
          'Selecciona un cliente registrado o ingresa los datos del cliente presencial',
          400,
          'CLIENT_REQUIRED'
        )
      }
    }

    // La restricción EXCLUDE USING gist (23P01) garantiza cero dobles reservas simultáneas
    return appointmentsRepo.insertAppointment(client, {
      branchId: actor.branchId,
      clientId: resolvedClientId,
      barberId: input.barberId,
      serviceId: input.serviceId,
      startAt: startIso,
      endAt: endIso,
      status: initialStatus,
      source,
      notes: input.notes || '',
    })
  })

  const fullRow = await appointmentsRepo.findAppointmentById(actor.branchId, appointmentId)
  return mapAppointment(fullRow)
}

export async function updateStatus(actor, appointmentId, nextStatus) {
  const existing = await appointmentsRepo.findAppointmentById(actor.branchId, appointmentId)
  if (!existing) {
    throw new AppError('Cita no encontrada', 404, 'APPOINTMENT_NOT_FOUND')
  }

  if (actor.role === 'client') {
    if (existing.client_id !== actor.id || nextStatus !== 'cancelled') {
      throw new AppError('Solo puedes cancelar tus propias citas', 403, 'FORBIDDEN')
    }
    if (!['pending', 'confirmed'].includes(existing.status)) {
      throw new AppError('Esta cita ya no puede cancelarse', 409, 'INVALID_STATUS_TRANSITION')
    }
  } else if (actor.role === 'barber' && existing.barber_id !== actor.id) {
    throw new AppError('No puedes modificar citas de otro barbero', 403, 'FORBIDDEN')
  }

  const allowedNext = ALLOWED_TRANSITIONS[existing.status] || []
  if (!allowedNext.includes(nextStatus)) {
    throw new AppError(
      `No se puede cambiar el estado de "${existing.status}" a "${nextStatus}"`,
      409,
      'INVALID_STATUS_TRANSITION'
    )
  }

  await appointmentsRepo.updateAppointmentStatus(actor.branchId, appointmentId, nextStatus)
  const updated = await appointmentsRepo.findAppointmentById(actor.branchId, appointmentId)
  return mapAppointment(updated)
}

export async function reschedule(actor, appointmentId, startAtIso) {
  const existing = await appointmentsRepo.findAppointmentById(actor.branchId, appointmentId)
  if (!existing) {
    throw new AppError('Cita no encontrada', 404, 'APPOINTMENT_NOT_FOUND')
  }

  if (actor.role === 'barber' && existing.barber_id !== actor.id) {
    throw new AppError('No puedes reprogramar citas de otro barbero', 403, 'FORBIDDEN')
  }

  if (!['pending', 'confirmed'].includes(existing.status)) {
    throw new AppError(
      'Solo se pueden reprogramar citas pendientes o confirmadas',
      409,
      'INVALID_STATUS_TRANSITION'
    )
  }

  const startDate = assertIntervalValidAndFuture(startAtIso)
  const endDate = new Date(startDate.getTime() + existing.duration_minutes * 60 * 1000)
  const startIso = startDate.toISOString()
  const endIso = endDate.toISOString()

  const timezone = await appointmentsRepo.findBranchTimezone(actor.branchId)
  const withinSchedule = await appointmentsRepo.isWithinBarberSchedule(
    actor.branchId,
    existing.barber_id,
    startIso,
    endIso,
    timezone
  )
  if (!withinSchedule) {
    throw new AppError(
      'El nuevo horario está fuera del turno laboral del barbero',
      409,
      'OUTSIDE_BARBER_SCHEDULE'
    )
  }

  const hasTimeOff = await appointmentsRepo.hasTimeOffConflict(
    actor.branchId,
    existing.barber_id,
    startIso,
    endIso
  )
  if (hasTimeOff) {
    throw new AppError(
      'El barbero tiene un descanso o bloqueo en ese horario',
      409,
      'BARBER_TIME_OFF'
    )
  }

  await appointmentsRepo.rescheduleAppointment(actor.branchId, appointmentId, startIso, endIso)
  const updated = await appointmentsRepo.findAppointmentById(actor.branchId, appointmentId)
  return mapAppointment(updated)
}
