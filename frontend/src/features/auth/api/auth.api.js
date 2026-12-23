import { apiRequest } from '@/shared/api/httpClient.js'

export function healthRequest() {
  return apiRequest('/health')
}

export function loginRequest(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function registerRequest(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: payload,
  })
}

export function refreshRequest() {
  return apiRequest('/auth/refresh', {
    method: 'POST',
  })
}

export function logoutRequest() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  })
}

export function meRequest() {
  return apiRequest('/auth/me')
}
