import { apiRequest } from '@/shared/api/httpClient.js'

export function listBarbersRequest({ includeInactive = true, signal } = {}) {
  const query = includeInactive ? '?includeInactive=true' : ''
  return apiRequest(`/barbers${query}`, { signal })
}

export function createBarberRequest(payload) {
  return apiRequest('/barbers', {
    method: 'POST',
    body: payload,
  })
}

export function updateBarberStatusRequest(barberId, isActive) {
  return apiRequest(`/barbers/${barberId}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function listSchedulesRequest(barberId, { signal } = {}) {
  return apiRequest(`/barbers/${barberId}/schedules`, { signal })
}

export function createScheduleRequest(barberId, payload) {
  return apiRequest(`/barbers/${barberId}/schedules`, {
    method: 'POST',
    body: payload,
  })
}

export function deleteScheduleRequest(barberId, scheduleId) {
  return apiRequest(`/barbers/${barberId}/schedules/${scheduleId}`, {
    method: 'DELETE',
  })
}

export function listTimeOffRequest(barberId, { signal } = {}) {
  return apiRequest(`/barbers/${barberId}/time-off`, { signal })
}

export function createTimeOffRequest(barberId, payload) {
  return apiRequest(`/barbers/${barberId}/time-off`, {
    method: 'POST',
    body: payload,
  })
}

export function deleteTimeOffRequest(barberId, timeOffId) {
  return apiRequest(`/barbers/${barberId}/time-off/${timeOffId}`, {
    method: 'DELETE',
  })
}
