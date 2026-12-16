import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})

export const registerSchema = z.object({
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
