import { ZodError } from 'zod'
import { env } from '../config/env.js'

/**
 * Error operativo controlado para respuestas HTTP consistentes.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'))
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    })
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Datos de entrada inválidos',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }

  // Violación de restricción UNIQUE en PostgreSQL
  if (err?.code === '23505') {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'El recurso ya existe con los datos proporcionados',
      },
    })
  }

  // Violación de restricción EXCLUDE (doble reserva simultánea de barbero)
  if (err?.code === '23P01') {
    return res.status(409).json({
      error: {
        code: 'SLOT_UNAVAILABLE',
        message: 'Este horario ya fue reservado. Selecciona otro espacio disponible.',
      },
    })
  }

  console.error('Error no controlado:', err)

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: env.NODE_ENV === 'production' ? 'Error interno del servidor' : err.message,
    },
  })
}
