import {
  availabilityQuerySchema,
  listAppointmentsQuerySchema,
} from './appointments.schemas.js'
import * as appointmentsService from './appointments.service.js'

export async function listServices(req, res, next) {
  try {
    const services = await appointmentsService.listServices(req.user)
    return res.status(200).json({ services })
  } catch (error) {
    return next(error)
  }
}

export async function listClients(req, res, next) {
  try {
    const clients = await appointmentsService.listClients(req.user)
    return res.status(200).json({ clients })
  } catch (error) {
    return next(error)
  }
}

export async function getAvailability(req, res, next) {
  try {
    const query = availabilityQuerySchema.parse(req.query)
    const availability = await appointmentsService.getAvailability(req.user, query)
    return res.status(200).json(availability)
  } catch (error) {
    return next(error)
  }
}

export async function listAppointments(req, res, next) {
  try {
    const filters = listAppointmentsQuerySchema.parse(req.query)
    const appointments = await appointmentsService.listAppointments(req.user, filters)
    return res.status(200).json({ appointments })
  } catch (error) {
    return next(error)
  }
}

export async function createAppointment(req, res, next) {
  try {
    const appointment = await appointmentsService.createAppointment(req.user, req.body)
    return res.status(201).json({ appointment })
  } catch (error) {
    return next(error)
  }
}

export async function updateStatus(req, res, next) {
  try {
    const appointment = await appointmentsService.updateStatus(
      req.user,
      req.params.appointmentId,
      req.body.status
    )
    return res.status(200).json({ appointment })
  } catch (error) {
    return next(error)
  }
}

export async function reschedule(req, res, next) {
  try {
    const appointment = await appointmentsService.reschedule(
      req.user,
      req.params.appointmentId,
      req.body.startAt
    )
    return res.status(200).json({ appointment })
  } catch (error) {
    return next(error)
  }
}
