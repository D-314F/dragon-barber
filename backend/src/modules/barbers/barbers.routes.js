import { Router } from 'express'
import { authenticate, requireRole } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import * as barbersController from './barbers.controller.js'
import {
  barberIdParamSchema,
  createBarberSchema,
  createScheduleSchema,
  createTimeOffSchema,
  scheduleIdParamSchema,
  timeOffIdParamSchema,
  updateBarberStatusSchema,
} from './barbers.schemas.js'

const router = Router()

// Todas las rutas de barberos requieren sesión autenticada
router.use(authenticate)

// Barberos
router.get('/', barbersController.listBarbers)
router.post('/', requireRole('admin'), validate({ body: createBarberSchema }), barbersController.createBarber)
router.patch(
  '/:barberId/status',
  requireRole('admin'),
  validate({ params: barberIdParamSchema, body: updateBarberStatusSchema }),
  barbersController.updateBarberStatus
)

// Turnos semanales
router.get(
  '/:barberId/schedules',
  validate({ params: barberIdParamSchema }),
  barbersController.listSchedules
)
router.post(
  '/:barberId/schedules',
  requireRole('admin', 'barber'),
  validate({ params: barberIdParamSchema, body: createScheduleSchema }),
  barbersController.createSchedule
)
router.delete(
  '/:barberId/schedules/:scheduleId',
  requireRole('admin', 'barber'),
  validate({ params: scheduleIdParamSchema }),
  barbersController.deleteSchedule
)

// Bloqueos y descansos puntuales
router.get(
  '/:barberId/time-off',
  validate({ params: barberIdParamSchema }),
  barbersController.listTimeOff
)
router.post(
  '/:barberId/time-off',
  requireRole('admin', 'barber'),
  validate({ params: barberIdParamSchema, body: createTimeOffSchema }),
  barbersController.createTimeOff
)
router.delete(
  '/:barberId/time-off/:timeOffId',
  requireRole('admin', 'barber'),
  validate({ params: timeOffIdParamSchema }),
  barbersController.deleteTimeOff
)

export default router
