import { z } from 'zod'

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/

export const DAY_OPTIONS = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
]

export const DAY_LABELS = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
}

export const createBarberSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(120, 'El nombre es demasiado largo'),
  email: z.string().trim().email('Ingresa un correo electrónico válido').max(160),
  phone: z
    .string()
    .trim()
    .refine((val) => val === '' || val.length >= 7, 'El teléfono debe tener al menos 7 dígitos')
    .optional()
    .default(''),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña es demasiado larga'),
})

export const createScheduleSchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(timeRegex, 'Hora de inicio inválida (HH:MM)'),
    endTime: z.string().regex(timeRegex, 'Hora de fin inválida (HH:MM)'),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'La hora de fin debe ser posterior a la de inicio',
    path: ['endTime'],
  })

export const createTimeOffSchema = z
  .object({
    startAt: z.string().min(1, 'Selecciona fecha y hora de inicio'),
    endAt: z.string().min(1, 'Selecciona fecha y hora de fin'),
    reason: z.string().trim().max(200, 'Máximo 200 caracteres').optional().default(''),
  })
  .refine(
    (data) => !data.startAt || !data.endAt || new Date(data.endAt) > new Date(data.startAt),
    {
      message: 'La fecha/hora de fin debe ser posterior a la de inicio',
      path: ['endAt'],
    }
  )
