import bcrypt from 'bcryptjs'
import { AppError } from '../../middlewares/errorHandler.js'
import * as barbersRepo from './barbers.repository.js'

const BCRYPT_ROUNDS = 10

function mapBarber(row) {
  return {
    id: row.id,
    branchId: row.branch_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    isActive: row.is_active,
    createdAt: row.created_at,
    schedulesCount: row.schedules_count ?? 0,
    upcomingTimeOffCount: row.upcoming_time_off_count ?? 0,
  }
}

function mapSchedule(row) {
  return {
    id: row.id,
    barberId: row.barber_id,
    dayOfWeek: row.day_of_week,
    startTime: String(row.start_time).slice(0, 5),
    endTime: String(row.end_time).slice(0, 5),
    isActive: row.is_active,
  }
}

function mapTimeOff(row) {
  return {
    id: row.id,
    barberId: row.barber_id,
    startAt: row.start_at,
    endAt: row.end_at,
    reason: row.reason,
    createdAt: row.created_at,
  }
}

function assertCanManageBarber(actor, barberId) {
  if (actor.role === 'admin') return
  if (actor.role === 'barber' && actor.id === barberId) return
  throw new AppError('No tienes permisos para modificar la agenda de este barbero', 403, 'FORBIDDEN')
}

async function ensureBarberExists(branchId, barberId) {
  const barber = await barbersRepo.findBarberById(branchId, barberId)
  if (!barber) {
    throw new AppError('Barbero no encontrado en esta sede', 404, 'BARBER_NOT_FOUND')
  }
  return barber
}

export async function listBarbers(actor, { includeInactive = false } = {}) {
  const canSeeInactive = actor.role === 'admin' && includeInactive
  const rows = await barbersRepo.listBarbersByBranch(actor.branchId, {
    includeInactive: canSeeInactive,
  })
  return rows.map(mapBarber)
}

export async function createBarber(actor, { fullName, email, phone, password }) {
  const existing = await barbersRepo.findUserByEmail(email)
  if (existing) {
    throw new AppError('Ya existe un usuario registrado con ese correo', 409, 'EMAIL_IN_USE')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const created = await barbersRepo.createBarber({
    branchId: actor.branchId,
    fullName,
    email,
    phone,
    passwordHash,
  })
  return mapBarber(created)
}

export async function updateBarberStatus(actor, barberId, isActive) {
  await ensureBarberExists(actor.branchId, barberId)
  const updated = await barbersRepo.updateBarberStatus(actor.branchId, barberId, isActive)
  return mapBarber(updated)
}

export async function listSchedules(actor, barberId) {
  await ensureBarberExists(actor.branchId, barberId)
  const rows = await barbersRepo.listSchedulesByBarber(actor.branchId, barberId)
  return rows.map(mapSchedule)
}

export async function createSchedule(actor, barberId, { dayOfWeek, startTime, endTime }) {
  assertCanManageBarber(actor, barberId)
  await ensureBarberExists(actor.branchId, barberId)

  const overlaps = await barbersRepo.hasOverlappingSchedule(
    actor.branchId,
    barberId,
    dayOfWeek,
    startTime,
    endTime
  )
  if (overlaps) {
    throw new AppError(
      'Este turno se cruza con otro horario ya registrado para ese día',
      409,
      'SCHEDULE_OVERLAP'
    )
  }

  const created = await barbersRepo.createSchedule({
    branchId: actor.branchId,
    barberId,
    dayOfWeek,
    startTime,
    endTime,
  })
  return mapSchedule(created)
}

export async function deleteSchedule(actor, barberId, scheduleId) {
  assertCanManageBarber(actor, barberId)
  await ensureBarberExists(actor.branchId, barberId)

  const deleted = await barbersRepo.deleteSchedule(actor.branchId, barberId, scheduleId)
  if (!deleted) {
    throw new AppError('Turno no encontrado', 404, 'SCHEDULE_NOT_FOUND')
  }
  return { id: deleted.id }
}

export async function listTimeOff(actor, barberId) {
  await ensureBarberExists(actor.branchId, barberId)
  const rows = await barbersRepo.listTimeOffByBarber(actor.branchId, barberId)
  return rows.map(mapTimeOff)
}

export async function createTimeOff(actor, barberId, { startAt, endAt, reason }) {
  assertCanManageBarber(actor, barberId)
  await ensureBarberExists(actor.branchId, barberId)

  const overlaps = await barbersRepo.hasOverlappingTimeOff(
    actor.branchId,
    barberId,
    startAt,
    endAt
  )
  if (overlaps) {
    throw new AppError(
      'Este bloqueo se cruza con otro descanso o ausencia ya registrada',
      409,
      'TIME_OFF_OVERLAP'
    )
  }

  const created = await barbersRepo.createTimeOff({
    branchId: actor.branchId,
    barberId,
    startAt,
    endAt,
    reason,
  })
  return mapTimeOff(created)
}

export async function deleteTimeOff(actor, barberId, timeOffId) {
  assertCanManageBarber(actor, barberId)
  await ensureBarberExists(actor.branchId, barberId)

  const deleted = await barbersRepo.deleteTimeOff(actor.branchId, barberId, timeOffId)
  if (!deleted) {
    throw new AppError('Bloqueo no encontrado', 404, 'TIME_OFF_NOT_FOUND')
  }
  return { id: deleted.id }
}
