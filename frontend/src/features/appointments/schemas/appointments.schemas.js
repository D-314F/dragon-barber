import { z } from 'zod'

export const STATUS_META = {
  pending: {
    label: 'Pendiente',
    badgeClass: 'bg-status-warning/15 text-status-warning border border-status-warning/35',
  },
  confirmed: {
    label: 'Confirmada',
    badgeClass: 'bg-status-info/15 text-status-info border border-status-info/35',
  },
  in_progress: {
    label: 'En silla',
    badgeClass: 'bg-brand-subtle text-brand-primary border border-border-brand',
  },
  completed: {
    label: 'Completada',
    badgeClass: 'bg-status-success/15 text-status-success border border-status-success/35',
  },
  cancelled: {
    label: 'Cancelada',
    badgeClass: 'bg-status-danger/15 text-status-danger border border-status-danger/35',
  },
  no_show: {
    label: 'No asistió',
    badgeClass: 'bg-bg-elevated text-text-muted border border-border-subtle',
  },
}

export const STATUS_OPTIONS = [
  { value: '', label: 'Todos los estados' },
  { value: 'pending', label: 'Pendiente' },
  { value: 'confirmed', label: 'Confirmada' },
  { value: 'in_progress', label: 'En silla' },
  { value: 'completed', label: 'Completada' },
  { value: 'cancelled', label: 'Cancelada' },
  { value: 'no_show', label: 'No asistió' },
]

export const STAFF_TRANSITIONS = {
  pending: [
    { next: 'confirmed', label: 'Confirmar', variant: 'primary' },
    { next: 'in_progress', label: 'En silla', variant: 'secondary' },
    { next: 'no_show', label: 'No asistió', variant: 'ghost', confirm: true },
    { next: 'cancelled', label: 'Cancelar', variant: 'danger', confirm: true },
  ],
  confirmed: [
    { next: 'in_progress', label: 'En silla', variant: 'primary' },
    { next: 'completed', label: 'Completar', variant: 'secondary' },
    { next: 'no_show', label: 'No asistió', variant: 'ghost', confirm: true },
    { next: 'cancelled', label: 'Cancelar', variant: 'danger', confirm: true },
  ],
  in_progress: [
    { next: 'completed', label: 'Completar', variant: 'primary' },
    { next: 'cancelled', label: 'Cancelar', variant: 'danger', confirm: true },
  ],
  completed: [],
  cancelled: [],
  no_show: [],
}

export function formatCopPrice(priceCents = 0) {
  const amount = Math.round(priceCents / 100)
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatAppointmentDateTime(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function getTodayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const walkInClientSchema = z.object({
  fullName: z.string().trim().min(2, 'Ingresa el nombre del cliente').max(120),
  phone: z
    .string()
    .trim()
    .max(30, 'Teléfono demasiado largo')
    .refine((val) => val === '' || val.length >= 7, 'Mínimo 7 dígitos')
    .optional()
    .default(''),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Correo inválido'
    )
    .optional()
    .default(''),
})
