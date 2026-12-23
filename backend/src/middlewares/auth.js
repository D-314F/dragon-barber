import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './errorHandler.js'

/**
 * Verifica el Access Token JWT enviado en Authorization: Bearer <token>.
 */
export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Token de acceso requerido', 401, 'UNAUTHORIZED'))
  }

  const token = authHeader.slice(7).trim()
  if (!token) {
    return next(new AppError('Token de acceso requerido', 401, 'UNAUTHORIZED'))
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET)
    req.user = {
      id: payload.sub,
      role: payload.role,
      branchId: payload.branchId,
    }
    return next()
  } catch {
    return next(new AppError('Token de acceso inválido o expirado', 401, 'INVALID_TOKEN'))
  }
}

/**
 * Restringe el acceso a uno o más roles permitidos (RBAC).
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Autenticación requerida', 401, 'UNAUTHORIZED'))
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('No tienes permisos para realizar esta acción', 403, 'FORBIDDEN'))
    }

    return next()
  }
}
