import { Router } from 'express'
import { authenticate, requireRole } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import * as appointmentsController from './appointments.controller.js'
import {
  appointmentIdParamSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
} from './appointments.schemas.js'

const router = Router()

router.use(authenticate)

// Catálogos auxiliares para agendar
router.get('/services', appointmentsController.listServices)
router.get('/clients', requireRole('admin', 'barber'), appointmentsController.listClients)

// Disponibilidad real y agenda
router.get('/availability', appointmentsController.getAvailability)
router.get('/', appointmentsController.listAppointments)
router.post('/', validate({ body: createAppointmentSchema }), appointmentsController.createAppointment)

// Transiciones de estado y reprogramación
router.patch(
  '/:appointmentId/status',
  validate({ params: appointmentIdParamSchema, body: updateAppointmentStatusSchema }),
  appointmentsController.updateStatus
)
router.patch(
  '/:appointmentId/reschedule',
  requireRole('admin', 'barber'),
  validate({ params: appointmentIdParamSchema, body: rescheduleAppointmentSchema }),
  appointmentsController.reschedule
)

export default router
