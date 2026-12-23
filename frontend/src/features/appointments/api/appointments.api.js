import { apiRequest } from '@/shared/api/httpClient.js'

export function listServicesRequest({ signal } = {}) {
  return apiRequest('/appointments/services', { signal })
}

export function listClientsRequest({ signal } = {}) {
  return apiRequest('/appointments/clients', { signal })
}

export function getAvailabilityRequest({ barberId, serviceId, date, signal }) {
  const params = new URLSearchParams({ barberId, serviceId, date })
  return apiRequest(`/appointments/availability?${params.toString()}`, { signal })
}

export function listAppointmentsRequest({ date, barberId, status, signal } = {}) {
  const params = new URLSearchParams()
  if (date) params.set('date', date)
  if (barberId) params.set('barberId', barberId)
  if (status) params.set('status', status)
  const qs = params.toString()
  return apiRequest(`/appointments${qs ? `?${qs}` : ''}`, { signal })
}

export function createAppointmentRequest(payload) {
  return apiRequest('/appointments', {
    method: 'POST',
    body: payload,
  })
}

export function updateAppointmentStatusRequest(appointmentId, status) {
  return apiRequest(`/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    body: { status },
  })
}

export function rescheduleAppointmentRequest(appointmentId, startAt) {
  return apiRequest(`/appointments/${appointmentId}/reschedule`, {
    method: 'PATCH',
    body: { startAt },
  })
}
