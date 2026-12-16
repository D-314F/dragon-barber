import { env } from '../../config/env.js'
import * as authService from './auth.service.js'

const REFRESH_COOKIE_NAME = 'dragon_refresh_token'

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

export async function register(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.register(req.body)
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions())
    return res.status(201).json({ user, accessToken })
  } catch (error) {
    return next(error)
  }
}

export async function login(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body)
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions())
    return res.status(200).json({ user, accessToken })
  } catch (error) {
    return next(error)
  }
}

export async function refresh(req, res, next) {
  try {
    const currentToken = req.cookies?.[REFRESH_COOKIE_NAME]
    const { user, accessToken, refreshToken } = await authService.refresh(currentToken)
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions())
    return res.status(200).json({ user, accessToken })
  } catch (error) {
    return next(error)
  }
}

export async function logout(req, res, next) {
  try {
    const currentToken = req.cookies?.[REFRESH_COOKIE_NAME]
    await authService.logout(currentToken)
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions())
    return res.status(200).json({ message: 'Sesión cerrada correctamente' })
  } catch (error) {
    return next(error)
  }
}

export async function me(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id)
    return res.status(200).json({ user })
  } catch (error) {
    return next(error)
  }
}
