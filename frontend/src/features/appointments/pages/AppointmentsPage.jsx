import { useCallback, useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  RefreshCw,
  Scissors,
  User,
} from 'lucide-react'
import { AppLayout } from '@/app/AppLayout.jsx'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { listBarbersRequest } from '@/features/barbers/api/barbers.api.js'
import { useTimeFormat } from '@/shared/time/useTimeFormat.js'
import {
  showConfirmAlert,
  showErrorAlert,
  showSuccessAlert,
  showWarningAlert,
} from '@/shared/ui/alerts.js'
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  TimeFormatToggle,
} from '@/shared/ui/index.js'
import {
  createAppointmentRequest,
  getAvailabilityRequest,
  listAppointmentsRequest,
  listClientsRequest,
  listServicesRequest,
  rescheduleAppointmentRequest,
  updateAppointmentStatusRequest,
} from '../api/appointments.api.js'
import {
  formatCopPrice,
  getTodayLocalDate,
  STAFF_TRANSITIONS,
  STATUS_META,
  STATUS_OPTIONS,
  walkInClientSchema,
} from '../schemas/appointments.schemas.js'

function mapZodIssues(issues) {
  const errors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (field && !errors[field]) errors[field] = issue.message
  }
  return errors
}

function SlotGrid({ slots, loading, selectedStartAt, onSelect, emptyText, formatTime }) {
  if (loading) {
    return (
      <p className="rounded-xl border border-border-subtle bg-bg-elevated p-6 text-center text-sm text-text-muted">
        Consultando disponibilidad real...
      </p>
    )
  }

  if (slots.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border-subtle bg-bg-elevated p-6 text-center text-sm text-text-muted">
        {emptyText}
      </p>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
      {slots.map((slot) => {
        const isSelected = selectedStartAt === slot.startAt
        return (
          <button
            key={slot.startAt}
            type="button"
            onClick={() => onSelect(slot.startAt)}
            className={clsx(
              'touch-target rounded-xl border px-3 text-sm font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap',
              isSelected
                ? 'border-brand-primary bg-brand-primary text-text-on-brand'
                : 'border-border-subtle bg-bg-elevated text-text-primary hover:border-border-brand hover:bg-brand-subtle'
            )}
          >
            {formatTime(slot.startAt)}
          </button>
        )
      })}
    </div>
  )
}

export function AppointmentsPage() {
  const { user } = useAuth()
  const { formatTime, formatDateTime: formatAppointmentDateTime } = useTimeFormat()
  const isClient = user?.role === 'client'
  const isAdmin = user?.role === 'admin'
  const isStaff = !isClient

  // Catálogos compartidos
  const [services, setServices] = useState([])
  const [barbers, setBarbers] = useState([])
  const [clients, setClients] = useState([])
  const [catalogError, setCatalogError] = useState('')

  // Vista cliente tabs
  const [clientTab, setClientTab] = useState('book')

  // Filtros de agenda
  const [filterDate, setFilterDate] = useState(isStaff ? getTodayLocalDate() : '')
  const [filterBarberId, setFilterBarberId] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [appointments, setAppointments] = useState([])
  const [loadingAppointments, setLoadingAppointments] = useState(true)
  const [reloadTick, setReloadTick] = useState(0)

  // Feedback global
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Estado reserva (compartido para cliente y modal manual de staff)
  const [isManualModalOpen, setIsManualModalOpen] = useState(false)
  const [clientMode, setClientMode] = useState('existing')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [walkInForm, setWalkInForm] = useState({ fullName: '', phone: '', email: '' })
  const [walkInErrors, setWalkInErrors] = useState({})
  const [bookingServiceId, setBookingServiceId] = useState('')
  const [bookingBarberId, setBookingBarberId] = useState(
    user?.role === 'barber' ? user.id : ''
  )
  const [bookingDate, setBookingDate] = useState(getTodayLocalDate())
  const [bookingSlot, setBookingSlot] = useState('')
  const [bookingNotes, setBookingNotes] = useState('')
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submittingBooking, setSubmittingBooking] = useState(false)

  // Modal de reprogramación
  const [rescheduleTarget, setRescheduleTarget] = useState(null)
  const [rescheduleDate, setRescheduleDate] = useState(getTodayLocalDate())
  const [rescheduleSlots, setRescheduleSlots] = useState([])
  const [rescheduleSlot, setRescheduleSlot] = useState('')
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false)
  const [savingReschedule, setSavingReschedule] = useState(false)

  // Confirmación de cancelación / no-show
  const [confirmState, setConfirmState] = useState(null)
  const [updatingStatusId, setUpdatingStatusId] = useState(null)

  const refreshAgenda = useCallback(() => {
    setLoadingAppointments(true)
    setReloadTick((prev) => prev + 1)
  }, [])

  // Cargar catálogos base
  useEffect(() => {
    const controller = new AbortController()
    const requests = [
      listServicesRequest({ signal: controller.signal }),
      listBarbersRequest({ includeInactive: false, signal: controller.signal }),
    ]
    if (isStaff) {
      requests.push(listClientsRequest({ signal: controller.signal }))
    }

    Promise.all(requests)
      .then((results) => {
        if (controller.signal.aborted) return
        const [srvData, brbData, cliData] = results
        setServices(srvData.services || [])
        setBarbers(brbData.barbers || [])
        if (cliData) setClients(cliData.clients || [])
        setCatalogError('')
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setCatalogError(error.message || 'No se pudieron cargar servicios o barberos')
      })

    return () => controller.abort()
  }, [isStaff])

  // Cargar agenda
  useEffect(() => {
    const controller = new AbortController()

    listAppointmentsRequest({
      date: filterDate || undefined,
      barberId: isAdmin && filterBarberId ? filterBarberId : undefined,
      status: filterStatus || undefined,
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return
        setAppointments(data.appointments || [])
        setErrorMessage('')
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setErrorMessage(error.message || 'No se pudo cargar la agenda')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAppointments(false)
      })

    return () => controller.abort()
  }, [filterDate, filterBarberId, filterStatus, isAdmin, reloadTick])

  // Cargar huecos reales disponibles para el formulario de reserva
  useEffect(() => {
    if (!bookingBarberId || !bookingServiceId || !bookingDate) return undefined
    const controller = new AbortController()

    getAvailabilityRequest({
      barberId: bookingBarberId,
      serviceId: bookingServiceId,
      date: bookingDate,
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return
        setSlots(data.slots || [])
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setSlots([])
        setErrorMessage(error.message || 'No se pudo consultar la disponibilidad')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSlots(false)
      })

    return () => controller.abort()
  }, [bookingBarberId, bookingServiceId, bookingDate, reloadTick])

  // Cargar huecos reales para reprogramar cita
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return undefined
    const controller = new AbortController()

    getAvailabilityRequest({
      barberId: rescheduleTarget.barberId,
      serviceId: rescheduleTarget.serviceId,
      date: rescheduleDate,
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return
        setRescheduleSlots(data.slots || [])
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setRescheduleSlots([])
        setErrorMessage(error.message || 'No se pudo consultar disponibilidad para reprogramar')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRescheduleSlots(false)
      })

    return () => controller.abort()
  }, [rescheduleTarget, rescheduleDate])

  const selectedService = useMemo(
    () => services.find((s) => s.id === bookingServiceId) ?? null,
    [services, bookingServiceId]
  )

  function updateBookingField(setter, value) {
    setBookingSlot('')
    setErrorMessage('')
    setSuccessMessage('')
    setter(value)
    if (
      (setter === setBookingServiceId ? value : bookingServiceId) &&
      (setter === setBookingBarberId ? value : bookingBarberId) &&
      (setter === setBookingDate ? value : bookingDate)
    ) {
      setLoadingSlots(true)
    }
  }

  async function requestCloseManualModal() {
    const hasDraft = Boolean(
      bookingServiceId ||
        bookingSlot ||
        bookingNotes.trim() ||
        selectedClientId ||
        walkInForm.fullName.trim() ||
        walkInForm.phone.trim() ||
        walkInForm.email.trim()
    )

    if (!hasDraft) {
      setIsManualModalOpen(false)
      return
    }

    const shouldClose = await showConfirmAlert({
      title: '¿Salir sin agendar?',
      text: 'Tienes datos seleccionados en esta cita. Si sales ahora, se descartarán.',
      confirmText: 'Sí, salir',
      cancelText: 'Seguir agendando',
      danger: true,
    })

    if (shouldClose) {
      setBookingSlot('')
      setBookingNotes('')
      setWalkInForm({ fullName: '', phone: '', email: '' })
      setWalkInErrors({})
      setSelectedClientId('')
      setIsManualModalOpen(false)
    }
  }

  async function requestCloseRescheduleModal() {
    if (!rescheduleSlot) {
      setRescheduleTarget(null)
      return
    }

    const shouldClose = await showConfirmAlert({
      title: '¿Cancelar reprogramación?',
      text: 'No se han guardado los cambios del nuevo horario.',
      confirmText: 'Sí, salir',
      cancelText: 'Seguir editando',
      danger: true,
    })

    if (shouldClose) {
      setRescheduleTarget(null)
      setRescheduleSlot('')
    }
  }

  async function handleCreateBooking(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setWalkInErrors({})

    if (!bookingServiceId || !bookingBarberId || !bookingSlot) {
      const msg = 'Selecciona servicio, barbero y un horario disponible.'
      setErrorMessage(msg)
      await showWarningAlert({ title: 'Faltan datos de la cita', text: msg })
      return
    }

    const payload = {
      serviceId: bookingServiceId,
      barberId: bookingBarberId,
      startAt: bookingSlot,
      notes: bookingNotes.trim(),
    }

    if (isStaff) {
      if (clientMode === 'existing') {
        if (!selectedClientId) {
          const msg =
            'Selecciona un cliente registrado (arriba en el formulario) o cambia a "Cliente presencial".'
          setErrorMessage(msg)
          await showWarningAlert({ title: 'Falta elegir el cliente', text: msg })
          return
        }
        payload.clientId = selectedClientId
      } else {
        const parsed = walkInClientSchema.safeParse(walkInForm)
        if (!parsed.success) {
          setWalkInErrors(mapZodIssues(parsed.error.issues))
          await showWarningAlert({
            title: 'Revisa los datos del cliente',
            text: 'Completa el nombre (y teléfono/correo válidos si los ingresas).',
          })
          return
        }
        payload.walkInClient = parsed.data
      }
    }

    setSubmittingBooking(true)
    try {
      const { appointment } = await createAppointmentRequest(payload)
      const formattedWhen = formatAppointmentDateTime(appointment.startAt)
      setBookingSlot('')
      setBookingNotes('')
      setWalkInForm({ fullName: '', phone: '', email: '' })
      setSelectedClientId('')
      setIsManualModalOpen(false)
      setSuccessMessage(
        `Cita agendada con ${appointment.barberName} (${formattedWhen}).`
      )
      await showSuccessAlert({
        title: '¡Cita agendada!',
        text: `${appointment.serviceName} con ${appointment.barberName} el ${formattedWhen} (${formatCopPrice(appointment.priceCents)}).`,
      })
      if (isClient) {
        setFilterDate('')
        setClientTab('list')
      }
      refreshAgenda()
    } catch (error) {
      const msg = error.message || 'No se pudo agendar la cita'
      setErrorMessage(msg)
      await showErrorAlert({ title: 'No se pudo agendar', text: msg })
      if (error.code === 'SLOT_UNAVAILABLE') {
        setLoadingSlots(true)
        setReloadTick((prev) => prev + 1)
      }
    } finally {
      setSubmittingBooking(false)
    }
  }

  async function performStatusChange(appointmentId, nextStatus) {
    setUpdatingStatusId(appointmentId)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      await updateAppointmentStatusRequest(appointmentId, nextStatus)
      const label = STATUS_META[nextStatus]?.label || nextStatus
      setSuccessMessage(`Estado actualizado a "${label}".`)
      setConfirmState(null)
      refreshAgenda()
    } catch (error) {
      setErrorMessage(error.message || 'No se pudo actualizar el estado')
      setConfirmState(null)
    } finally {
      setUpdatingStatusId(null)
    }
  }

  async function handleConfirmReschedule(event) {
    event.preventDefault()
    if (!rescheduleTarget || !rescheduleSlot) {
      setErrorMessage('Selecciona un nuevo horario disponible.')
      return
    }
    setSavingReschedule(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { appointment } = await rescheduleAppointmentRequest(
        rescheduleTarget.id,
        rescheduleSlot
      )
      setRescheduleTarget(null)
      setRescheduleSlot('')
      setSuccessMessage(
        `Cita reprogramada para ${formatAppointmentDateTime(appointment.startAt)}.`
      )
      refreshAgenda()
    } catch (error) {
      setErrorMessage(error.message || 'No se pudo reprogramar la cita')
    } finally {
      setSavingReschedule(false)
    }
  }

  function renderBookingForm() {
    return (
      <form onSubmit={handleCreateBooking} noValidate className="space-y-6">
        {isStaff && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border-subtle bg-bg-elevated p-1">
              <button
                type="button"
                onClick={() => {
                  setClientMode('existing')
                  setWalkInErrors({})
                }}
                className={clsx(
                  'touch-target rounded-lg text-sm font-medium transition-colors cursor-pointer',
                  clientMode === 'existing'
                    ? 'bg-brand-primary text-text-on-brand font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Cliente registrado
              </button>
              <button
                type="button"
                onClick={() => setClientMode('walkin')}
                className={clsx(
                  'touch-target rounded-lg text-sm font-medium transition-colors cursor-pointer',
                  clientMode === 'walkin'
                    ? 'bg-brand-primary text-text-on-brand font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Cliente presencial
              </button>
            </div>

            {clientMode === 'existing' ? (
              <Select
                label="Cliente"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
              >
                <option value="">Selecciona un cliente...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.email})
                  </option>
                ))}
              </Select>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Nombre completo"
                  value={walkInForm.fullName}
                  onChange={(e) => setWalkInForm((p) => ({ ...p, fullName: e.target.value }))}
                  error={walkInErrors.fullName}
                  placeholder="Ej. Andrés López"
                  required
                />
                <Input
                  label="Teléfono (opcional)"
                  type="tel"
                  value={walkInForm.phone}
                  onChange={(e) => setWalkInForm((p) => ({ ...p, phone: e.target.value }))}
                  error={walkInErrors.phone}
                  placeholder="+57 300 000 0000"
                />
                <Input
                  label="Correo (opcional)"
                  type="email"
                  value={walkInForm.email}
                  onChange={(e) => setWalkInForm((p) => ({ ...p, email: e.target.value }))}
                  error={walkInErrors.email}
                  placeholder="cliente@correo.com"
                  containerClassName="sm:col-span-2"
                />
              </div>
            )}
          </div>
        )}

        {/* Paso 1: Servicio */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-text-on-brand">
              1
            </span>
            <h3 className="text-sm font-semibold text-text-primary">Elige un servicio</h3>
          </div>

          {services.length === 0 ? (
            <p className="text-sm text-text-muted">No hay servicios activos registrados.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => {
                const active = bookingServiceId === service.id
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => updateBookingField(setBookingServiceId, service.id)}
                    className={clsx(
                      'touch-target flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors cursor-pointer',
                      active
                        ? 'border-border-brand bg-brand-subtle'
                        : 'border-border-subtle bg-bg-elevated hover:bg-bg-hover'
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-text-primary">
                        {service.name}
                      </span>
                      <Scissors className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-text-muted line-clamp-2">{service.description}</p>
                    <div className="mt-auto flex w-full items-center justify-between pt-1 text-xs font-semibold">
                      <span className="text-text-secondary">{service.durationMinutes} min</span>
                      <span className="text-brand-primary">
                        {formatCopPrice(service.priceCents)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Paso 2: Barbero */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-text-on-brand">
              2
            </span>
            <h3 className="text-sm font-semibold text-text-primary">Elige tu barbero</h3>
          </div>

          {user?.role === 'barber' ? (
            <div className="flex items-center gap-3 rounded-xl border border-border-brand bg-brand-subtle p-3">
              <Avatar name={user.fullName} size="md" active />
              <div>
                <p className="text-sm font-semibold text-text-primary">{user.fullName}</p>
                <p className="text-xs text-text-muted">Tu agenda personal</p>
              </div>
            </div>
          ) : barbers.length === 0 ? (
            <p className="text-sm text-text-muted">No hay barberos activos disponibles.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {barbers.map((barber) => {
                const active = bookingBarberId === barber.id
                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => updateBookingField(setBookingBarberId, barber.id)}
                    className={clsx(
                      'touch-target flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer',
                      active
                        ? 'border-border-brand bg-brand-subtle'
                        : 'border-border-subtle bg-bg-elevated hover:bg-bg-hover'
                    )}
                  >
                    <Avatar name={barber.fullName} size="md" active={active} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary truncate">
                        {barber.fullName}
                      </p>
                      <p className="text-xs text-text-muted">
                        {barber.schedulesCount} turnos activos
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Paso 3: Fecha y hora disponible */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-text-on-brand">
              3
            </span>
            <h3 className="text-sm font-semibold text-text-primary">Fecha y horario disponible</h3>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <Input
              label="Fecha"
              type="date"
              min={getTodayLocalDate()}
              value={bookingDate}
              onChange={(e) => updateBookingField(setBookingDate, e.target.value)}
              containerClassName="flex-1 min-w-44 max-w-xs"
            />
            <TimeFormatToggle compact />
          </div>

          {bookingServiceId && bookingBarberId && bookingDate ? (
            <SlotGrid
              slots={slots}
              loading={loadingSlots}
              selectedStartAt={bookingSlot}
              onSelect={setBookingSlot}
              formatTime={formatTime}
              emptyText="No hay espacios libres para esa fecha. Prueba otro día o barbero."
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border-subtle bg-bg-elevated p-5 text-sm text-text-muted">
              Selecciona primero un servicio y un barbero para ver sus horas disponibles.
            </p>
          )}
        </div>

        <Input
          label="Notas o indicaciones (opcional)"
          value={bookingNotes}
          onChange={(e) => setBookingNotes(e.target.value)}
          placeholder="Ej. Fade medio con tijera arriba"
          maxLength={500}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div className="text-sm text-text-secondary">
            {selectedService ? (
              <span>
                Total estimado:{' '}
                <strong className="text-brand-primary">
                  {formatCopPrice(selectedService.priceCents)}
                </strong>{' '}
                · {selectedService.durationMinutes} min
              </span>
            ) : (
              <span>Elige servicio, barbero y hora</span>
            )}
          </div>

          <Button
            type="submit"
            isLoading={submittingBooking}
            disabled={!bookingServiceId || !bookingBarberId || !bookingSlot}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{isClient ? 'Confirmar reserva' : 'Agendar cita'}</span>
          </Button>
        </div>
      </form>
    )
  }

  function renderAppointmentsList() {
    if (loadingAppointments) {
      return (
        <Card className="py-12 text-center text-sm text-text-muted">
          Cargando agenda...
        </Card>
      )
    }

    if (appointments.length === 0) {
      return (
        <Card className="py-12 text-center space-y-2">
          <Calendar className="mx-auto h-9 w-9 text-text-muted" aria-hidden="true" />
          <p className="text-sm font-medium text-text-secondary">
            No hay citas para los filtros seleccionados
          </p>
          <p className="text-xs text-text-muted">
            {isClient
              ? 'Usa la pestaña "Reservar cita" para agendar tu próximo corte.'
              : 'Puedes cambiar la fecha o crear una cita manual.'}
          </p>
        </Card>
      )
    }

    return (
      <div className="grid gap-4">
        {appointments.map((appt) => {
          const meta = STATUS_META[appt.status] || STATUS_META.pending
          const staffActions = STAFF_TRANSITIONS[appt.status] || []
          const clientCanCancel = isClient && ['pending', 'confirmed'].includes(appt.status)

          return (
            <Card key={appt.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={clsx('rounded-full px-3 py-1 text-xs font-semibold', meta.badgeClass)}>
                      {meta.label}
                    </span>
                    <span className="rounded-full border border-border-subtle bg-bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-text-muted">
                      {appt.source === 'manual' ? 'Manual' : 'Online'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatAppointmentDateTime(appt.startAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-text-primary">
                    {appt.serviceName}{' '}
                    <span className="text-sm font-normal text-text-muted">
                      ({appt.durationMinutes} min · {formatCopPrice(appt.priceCents)})
                    </span>
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                      Cliente: <strong className="text-text-primary">{appt.clientName}</strong>
                      {appt.clientPhone ? ` (${appt.clientPhone})` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                      Barbero: <strong className="text-text-primary">{appt.barberName}</strong>
                    </span>
                  </div>

                  {appt.notes && (
                    <p className="rounded-xl bg-bg-elevated px-3 py-2 text-xs text-text-secondary border border-border-subtle">
                      Nota: {appt.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isStaff && ['pending', 'confirmed'].includes(appt.status) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setRescheduleTarget(appt)
                        setRescheduleDate(appt.startAt.slice(0, 10))
                        setRescheduleSlot('')
                        setLoadingRescheduleSlots(true)
                      }}
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      <span>Reprogramar</span>
                    </Button>
                  )}

                  {isStaff &&
                    staffActions.map((action) => (
                      <Button
                        key={action.next}
                        variant={action.variant}
                        isLoading={updatingStatusId === appt.id}
                        onClick={() => {
                          if (action.confirm) {
                            setConfirmState({
                              id: appt.id,
                              nextStatus: action.next,
                              title: `${action.label} cita`,
                              message: `¿Confirmas marcar como "${STATUS_META[action.next]?.label}" la cita de ${appt.clientName}?`,
                              confirmLabel: action.label,
                            })
                          } else {
                            performStatusChange(appt.id, action.next)
                          }
                        }}
                      >
                        {action.label}
                      </Button>
                    ))}

                  {clientCanCancel && (
                    <Button
                      variant="danger"
                      isLoading={updatingStatusId === appt.id}
                      onClick={() =>
                        setConfirmState({
                          id: appt.id,
                          nextStatus: 'cancelled',
                          title: 'Cancelar cita',
                          message: `¿Seguro que deseas cancelar tu cita de ${appt.serviceName}?`,
                          confirmLabel: 'Sí, cancelar',
                        })
                      }
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary">
              Agendamiento sin cruces
            </p>
            <h1 className="font-display text-2xl font-bold tracking-wide text-text-primary sm:text-3xl">
              {isClient ? 'Reservar Cita' : 'Agenda del Día'}
            </h1>
            <p className="text-sm text-text-muted">
              {isClient
                ? 'Disponibilidad calculada en tiempo real según el turno de cada barbero.'
                : 'Gestiona citas online y presenciales, retrasos y estados de atención.'}
            </p>
          </div>

          {isStaff && (
            <Button
              onClick={() => {
                setErrorMessage('')
                setSuccessMessage('')
                setIsManualModalOpen(true)
              }}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>Nueva cita manual</span>
            </Button>
          )}
        </div>

        {(catalogError || errorMessage) && (
          <div
            role="alert"
            className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-sm text-status-danger"
          >
            {catalogError || errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-status-success/40 bg-status-success/10 px-4 py-3 text-sm text-status-success"
          >
            {successMessage}
          </div>
        )}

        {isClient ? (
          <>
            <div
              role="tablist"
              aria-label="Secciones de citas"
              className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={clientTab === 'book'}
                onClick={() => setClientTab('book')}
                className={clsx(
                  'touch-target rounded-lg px-5 text-sm font-medium transition-colors cursor-pointer',
                  clientTab === 'book'
                    ? 'bg-brand-primary text-text-on-brand font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Reservar cita
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={clientTab === 'list'}
                onClick={() => {
                  setClientTab('list')
                  setFilterDate('')
                  refreshAgenda()
                }}
                className={clsx(
                  'touch-target rounded-lg px-5 text-sm font-medium transition-colors cursor-pointer',
                  clientTab === 'list'
                    ? 'bg-brand-primary text-text-on-brand font-semibold'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Mis citas
              </button>
            </div>

            {clientTab === 'book' ? (
              <Card accent>{renderBookingForm()}</Card>
            ) : (
              renderAppointmentsList()
            )}
          </>
        ) : (
          <>
            <Card className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <Input
                label="Fecha"
                type="date"
                value={filterDate}
                onChange={(e) => {
                  setLoadingAppointments(true)
                  setFilterDate(e.target.value)
                }}
              />

              {isAdmin && (
                <Select
                  label="Barbero"
                  value={filterBarberId}
                  onChange={(e) => {
                    setLoadingAppointments(true)
                    setFilterBarberId(e.target.value)
                  }}
                >
                  <option value="">Todos los barberos</option>
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.fullName}
                    </option>
                  ))}
                </Select>
              )}

              <Select
                label="Estado"
                value={filterStatus}
                onChange={(e) => {
                  setLoadingAppointments(true)
                  setFilterStatus(e.target.value)
                }}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>

              <Button
                variant="secondary"
                onClick={() => {
                  setLoadingAppointments(true)
                  setFilterDate('')
                  setFilterBarberId('')
                  setFilterStatus('')
                }}
              >
                Ver todas
              </Button>
            </Card>

            {renderAppointmentsList()}
          </>
        )}
      </div>

      {/* Modal: Nueva cita manual (walk-in / teléfono) */}
      <Modal
        isOpen={isManualModalOpen}
        onClose={requestCloseManualModal}
        title="Registrar cita manual"
        description="Agenda un cliente registrado o presencial usando solo huecos libres reales."
        size="lg"
      >
        {renderBookingForm()}
      </Modal>

      {/* Modal: Reprogramar cita */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={requestCloseRescheduleModal}
        title="Reprogramar cita"
        description={
          rescheduleTarget
            ? `${rescheduleTarget.clientName} · ${rescheduleTarget.serviceName} (${rescheduleTarget.barberName})`
            : ''
        }
      >
        <form onSubmit={handleConfirmReschedule} className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <Input
              label="Nueva fecha"
              type="date"
              min={getTodayLocalDate()}
              value={rescheduleDate}
              onChange={(e) => {
                setRescheduleDate(e.target.value)
                setRescheduleSlot('')
                setLoadingRescheduleSlots(true)
              }}
              containerClassName="flex-1 min-w-44"
            />
            <TimeFormatToggle compact />
          </div>

          <SlotGrid
            slots={rescheduleSlots}
            loading={loadingRescheduleSlots}
            selectedStartAt={rescheduleSlot}
            onSelect={setRescheduleSlot}
            formatTime={formatTime}
            emptyText="No hay horarios libres ese día para reprogramar."
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={requestCloseRescheduleModal}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={savingReschedule} disabled={!rescheduleSlot}>
              Guardar nuevo horario
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmación de cancelación / inasistencia */}
      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={() => performStatusChange(confirmState.id, confirmState.nextStatus)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirmar'}
        variant="danger"
        isLoading={Boolean(confirmState && updatingStatusId === confirmState.id)}
      />
    </AppLayout>
  )
}
