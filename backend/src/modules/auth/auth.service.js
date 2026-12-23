import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'
import { AppError } from '../../middlewares/errorHandler.js'
import * as authRepo from './auth.repository.js'

const BCRYPT_ROUNDS = 10

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function sanitizeUser(user) {
  return {
    id: user.id,
    branchId: user.branch_id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  }
}

function signAccessToken(user) {
  return jwt.sign(
    { role: user.role, branchId: user.branch_id },
    env.JWT_ACCESS_SECRET,
    { subject: user.id, expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  )
}

function signRefreshToken(user) {
  return jwt.sign(
    { type: 'refresh', jti: crypto.randomUUID() },
    env.JWT_REFRESH_SECRET,
    { subject: user.id, expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  )
}

async function issueSessionTokens(user) {
  const accessToken = signAccessToken(user)
  const refreshToken = signRefreshToken(user)

  const decoded = jwt.decode(refreshToken)
  const expiresAt = new Date(decoded.exp * 1000)

  await authRepo.saveRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  })

  return { accessToken, refreshToken }
}

export async function register({ fullName, email, phone, password }) {
  const existing = await authRepo.findUserByEmail(email)
  if (existing) {
    throw new AppError('Ya existe una cuenta registrada con este correo', 409, 'EMAIL_IN_USE')
  }

  const branchId = await authRepo.findDefaultBranchId()
  if (!branchId) {
    throw new AppError('No hay una sede activa configurada en el sistema', 500, 'BRANCH_NOT_FOUND')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  // El registro público siempre asigna el rol 'client' por seguridad
  const user = await authRepo.createUser({
    branchId,
    fullName,
    email,
    phone,
    passwordHash,
    role: 'client',
  })

  const tokens = await issueSessionTokens(user)
  return { user: sanitizeUser(user), ...tokens }
}

export async function login({ email, password }) {
  const user = await authRepo.findUserByEmail(email)
  if (!user) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS')
  }

  if (!user.is_active) {
    throw new AppError('Tu cuenta se encuentra desactivada', 403, 'ACCOUNT_DISABLED')
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash)
  if (!passwordMatches) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS')
  }

  const tokens = await issueSessionTokens(user)
  return { user: sanitizeUser(user), ...tokens }
}

export async function refresh(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token requerido', 401, 'UNAUTHORIZED')
  }

  let payload
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET)
  } catch {
    throw new AppError('Refresh token inválido o expirado', 401, 'INVALID_REFRESH_TOKEN')
  }

  const tokenHash = hashToken(refreshToken)
  const stored = await authRepo.findActiveRefreshToken(tokenHash)

  if (!stored || stored.revoked_at || new Date(stored.expires_at) <= new Date()) {
    throw new AppError('Sesión revocada o expirada', 401, 'INVALID_REFRESH_TOKEN')
  }

  const user = await authRepo.findUserById(payload.sub)
  if (!user || !user.is_active) {
    throw new AppError('Usuario no disponible', 401, 'UNAUTHORIZED')
  }

  // Rotación de refresh token: revocar el actual antes de emitir el nuevo
  await authRepo.revokeRefreshToken(tokenHash)
  const tokens = await issueSessionTokens(user)

  return { user: sanitizeUser(user), ...tokens }
}

export async function logout(refreshToken) {
  if (refreshToken) {
    await authRepo.revokeRefreshToken(hashToken(refreshToken))
  }
}

export async function getMe(userId) {
  const user = await authRepo.findUserById(userId)
  if (!user) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND')
  }
  return sanitizeUser(user)
}
