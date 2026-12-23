import { z } from 'zod'

const dateRegex = /^\d{4}-\d{2}-\d{2}$/

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'no_show',
]

export const appointmentIdParamSchema = z.object({
  appointmentId: z.string().uuid('ID de cita inválido'),
})

export const availabilityQuerySchema = z.object({
  barberId: z.string().uuid('ID de barbero inválido'),
  serviceId: z.string().uuid('ID de servicio inválido'),
  date: z.string().regex(dateRegex, 'Fecha inválida (usa formato YYYY-MM-DD)'),
})

export const listAppointmentsQuerySchema = z.object({
  date: z.string().regex(dateRegex, 'Fecha inválida (usa formato YYYY-MM-DD)').optional(),
  barberId: z.string().uuid('ID de barbero inválido').optional(),
  status: z.enum(APPOINTMENT_STATUSES).optional(),
})

const walkInClientSchema = z.object({
  fullName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(120),
  phone: z
    .string()
    .trim()
    .max(30, 'Teléfono demasiado largo')
    .refine((val) => val === '' || val.length >= 7, 'Teléfono inválido')
    .optional()
    .default(''),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(160)
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Correo inválido')
    .optional()
    .default(''),
})

export const createAppointmentSchema = z.object({
  barberId: z.string().uuid('ID de barbero inválido'),
  serviceId: z.string().uuid('ID de servicio inválido'),
  startAt: z.string().datetime({ offset: true, message: 'Fecha/hora de inicio inválida' }),
  notes: z.string().trim().max(500, 'Máximo 500 caracteres').optional().default(''),
  clientId: z.string().uuid('ID de cliente inválido').optional(),
  walkInClient: walkInClientSchema.optional(),
})

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES, { message: 'Estado de cita inválido' }),
})

export const rescheduleAppointmentSchema = z.object({
  startAt: z.string().datetime({ offset: true, message: 'Fecha/hora de inicio inválida' }),
})
