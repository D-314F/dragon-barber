import * as barbersService from './barbers.service.js'

export async function listBarbers(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true'
    const barbers = await barbersService.listBarbers(req.user, { includeInactive })
    return res.status(200).json({ barbers })
  } catch (error) {
    return next(error)
  }
}

export async function createBarber(req, res, next) {
  try {
    const barber = await barbersService.createBarber(req.user, req.body)
    return res.status(201).json({ barber })
  } catch (error) {
    return next(error)
  }
}

export async function updateBarberStatus(req, res, next) {
  try {
    const barber = await barbersService.updateBarberStatus(
      req.user,
      req.params.barberId,
      req.body.isActive
    )
    return res.status(200).json({ barber })
  } catch (error) {
    return next(error)
  }
}

export async function listSchedules(req, res, next) {
  try {
    const schedules = await barbersService.listSchedules(req.user, req.params.barberId)
    return res.status(200).json({ schedules })
  } catch (error) {
    return next(error)
  }
}

export async function createSchedule(req, res, next) {
  try {
    const schedule = await barbersService.createSchedule(
      req.user,
      req.params.barberId,
      req.body
    )
    return res.status(201).json({ schedule })
  } catch (error) {
    return next(error)
  }
}

export async function deleteSchedule(req, res, next) {
  try {
    const deleted = await barbersService.deleteSchedule(
      req.user,
      req.params.barberId,
      req.params.scheduleId
    )
    return res.status(200).json({ deleted })
  } catch (error) {
    return next(error)
  }
}

export async function listTimeOff(req, res, next) {
  try {
    const timeOff = await barbersService.listTimeOff(req.user, req.params.barberId)
    return res.status(200).json({ timeOff })
  } catch (error) {
    return next(error)
  }
}

export async function createTimeOff(req, res, next) {
  try {
    const timeOff = await barbersService.createTimeOff(
      req.user,
      req.params.barberId,
      req.body
    )
    return res.status(201).json({ timeOff })
  } catch (error) {
    return next(error)
  }
}

export async function deleteTimeOff(req, res, next) {
  try {
    const deleted = await barbersService.deleteTimeOff(
      req.user,
      req.params.barberId,
      req.params.timeOffId
    )
    return res.status(200).json({ deleted })
  } catch (error) {
    return next(error)
  }
}
