import { z } from 'zod'

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/

export const barberIdParamSchema = z.object({
  barberId: z.string().uuid('ID de barbero inválido'),
})

export const scheduleIdParamSchema = z.object({
  barberId: z.string().uuid('ID de barbero inválido'),
  scheduleId: z.string().uuid('ID de turno inválido'),
})

export const timeOffIdParamSchema = z.object({
  barberId: z.string().uuid('ID de barbero inválido'),
  timeOffId: z.string().uuid('ID de bloqueo inválido'),
})

export const createBarberSchema = z.object({
  fullName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(120),
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(160),
  phone: z
    .string()
    .trim()
    .max(30, 'El teléfono no puede superar 30 caracteres')
    .refine((val) => val === '' || val.length >= 7, 'El teléfono debe tener al menos 7 dígitos')
    .optional()
    .default(''),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña es demasiado larga'),
})

export const updateBarberStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'El estado isActive es obligatorio' }),
})

export const createScheduleSchema = z
  .object({
    dayOfWeek: z.coerce
      .number()
      .int('El día debe ser un número entero')
      .min(0, 'El día debe estar entre 0 (Domingo) y 6 (Sábado)')
      .max(6, 'El día debe estar entre 0 (Domingo) y 6 (Sábado)'),
    startTime: z.string().regex(timeRegex, 'Hora de inicio inválida (formato HH:MM)'),
    endTime: z.string().regex(timeRegex, 'Hora de fin inválida (formato HH:MM)'),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'La hora de fin debe ser posterior a la hora de inicio',
    path: ['endTime'],
  })

export const createTimeOffSchema = z
  .object({
    startAt: z.string().datetime({ offset: true, message: 'Fecha/hora de inicio inválida' }),
    endAt: z.string().datetime({ offset: true, message: 'Fecha/hora de fin inválida' }),
    reason: z.string().trim().max(200, 'El motivo no puede superar 200 caracteres').optional().default(''),
  })
  .refine((data) => new Date(data.endAt) > new Date(data.startAt), {
    message: 'La fecha/hora de fin debe ser posterior a la de inicio',
    path: ['endAt'],
  })
