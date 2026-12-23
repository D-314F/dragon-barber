const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4001/api'

let accessToken = null
let refreshPromise = null

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function setAccessToken(token) {
  accessToken = token || null
}

export function getAccessToken() {
  return accessToken
}

async function parseJsonSafe(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function performRefresh() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })

      const data = await parseJsonSafe(response)
      if (!response.ok || !data?.accessToken) {
        setAccessToken(null)
        throw new ApiError(data?.error?.message || 'Sesión expirada', {
          status: response.status,
          code: data?.error?.code || 'UNAUTHORIZED',
        })
      }

      setAccessToken(data.accessToken)
      return data
    })().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

const AUTH_NO_RETRY_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']

/**
 * Cliente HTTP centralizado:
 * - Envía cookies HttpOnly (credentials: 'include').
 * - Adjunta Bearer accessToken en memoria.
 * - Reintenta una vez tras refrescar el token si recibe 401.
 */
export async function apiRequest(path, options = {}, _retried = false) {
  const { body, headers = {}, ...rest } = options
  const requestHeaders = { ...headers }

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = requestHeaders['Content-Type'] || 'application/json'
  }

  if (accessToken) {
    requestHeaders.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
    credentials: 'include',
    body: body !== undefined && !(body instanceof FormData) ? JSON.stringify(body) : body,
  })

  if (response.status === 401 && !_retried && !AUTH_NO_RETRY_PATHS.includes(path)) {
    try {
      await performRefresh()
      return apiRequest(path, options, true)
    } catch (refreshError) {
      setAccessToken(null)
      throw refreshError
    }
  }

  const data = await parseJsonSafe(response)

  if (!response.ok) {
    throw new ApiError(data?.error?.message || 'Error en la petición al servidor', {
      status: response.status,
      code: data?.error?.code || 'REQUEST_FAILED',
      details: data?.error?.details || null,
    })
  }

  return data
}
