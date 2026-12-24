import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import {
  CalendarClock,
  Clock,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { AppLayout } from '@/app/AppLayout.jsx'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { useTimeFormat } from '@/shared/time/useTimeFormat.js'
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  IconButton,
  Input,
  Modal,
  SearchField,
  Select,
  StatusSwitch,
  TimeFormatToggle,
} from '@/shared/ui/index.js'
import {
  createBarberRequest,
  createScheduleRequest,
  createTimeOffRequest,
  deleteScheduleRequest,
  deleteTimeOffRequest,
  listBarbersRequest,
  listSchedulesRequest,
  listTimeOffRequest,
  updateBarberStatusRequest,
} from '../api/barbers.api.js'
import {
  createBarberSchema,
  createScheduleSchema,
  createTimeOffSchema,
  DAY_LABELS,
  DAY_OPTIONS,
} from '../schemas/barbers.schemas.js'

function mapZodIssues(issues) {
  const errors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (field && !errors[field]) errors[field] = issue.message
  }
  return errors
}

export function BarbersPage() {
  const { user } = useAuth()
  const { formatHHMM, formatDateTime } = useTimeFormat()
  const isAdmin = user?.role === 'admin'

  const [barbers, setBarbers] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBarberId, setSelectedBarberId] = useState(null)
  const [loadingBarbers, setLoadingBarbers] = useState(true)
  const [barbersError, setBarbersError] = useState('')

  const [activeTab, setActiveTab] = useState('schedules')
  const [schedules, setSchedules] = useState([])
  const [timeOffList, setTimeOffList] = useState([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  // Modal nuevo barbero
  const [isBarberModalOpen, setIsBarberModalOpen] = useState(false)
  const [barberForm, setBarberForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })
  const [barberFormErrors, setBarberFormErrors] = useState({})
  const [savingBarber, setSavingBarber] = useState(false)

  // Modal nuevo turno
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState({
    dayOfWeek: '1',
    startTime: '09:00',
    endTime: '13:00',
  })
  const [scheduleFormErrors, setScheduleFormErrors] = useState({})
  const [savingSchedule, setSavingSchedule] = useState(false)

  // Modal nuevo bloqueo
  const [isTimeOffModalOpen, setIsTimeOffModalOpen] = useState(false)
  const [timeOffForm, setTimeOffForm] = useState({
    startAt: '',
    endAt: '',
    reason: '',
  })
  const [timeOffFormErrors, setTimeOffFormErrors] = useState({})
  const [savingTimeOff, setSavingTimeOff] = useState(false)

  // Diálogo de confirmación para acciones sensibles
  const [confirmState, setConfirmState] = useState(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const filteredBarbers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return barbers
    return barbers.filter(
      (b) =>
        b.fullName.toLowerCase().includes(query) ||
        b.email.toLowerCase().includes(query)
    )
  }, [barbers, searchQuery])

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) ?? null,
    [barbers, selectedBarberId]
  )

  const canEditSelected =
    Boolean(selectedBarber) && (isAdmin || selectedBarber.id === user?.id)

  const schedulesByDay = useMemo(() => {
    const grouped = new Map(DAY_OPTIONS.map((d) => [d.value, []]))
    for (const item of schedules) {
      const bucket = grouped.get(item.dayOfWeek) || []
      bucket.push(item)
      grouped.set(item.dayOfWeek, bucket)
    }
    return grouped
  }, [schedules])

  useEffect(() => {
    const controller = new AbortController()

    listBarbersRequest({ includeInactive: isAdmin, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        const list = data.barbers || []
        setBarbers(list)
        setBarbersError('')
        if (list.length > 0) {
          const ownBarber = user?.role === 'barber' ? list.find((b) => b.id === user.id) : null
          setSelectedBarberId((prev) => prev || ownBarber?.id || list[0].id)
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setBarbersError(error.message || 'No se pudo cargar la lista de barberos')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingBarbers(false)
      })

    return () => controller.abort()
  }, [isAdmin, user?.id, user?.role])

  useEffect(() => {
    if (!selectedBarberId) return undefined

    const controller = new AbortController()

    Promise.all([
      listSchedulesRequest(selectedBarberId, { signal: controller.signal }),
      listTimeOffRequest(selectedBarberId, { signal: controller.signal }),
    ])
      .then(([schedData, offData]) => {
        if (controller.signal.aborted) return
        setSchedules(schedData.schedules || [])
        setTimeOffList(offData.timeOff || [])
        setDetailError('')
      })
      .catch((error) => {
        if (error.name === 'AbortError' || controller.signal.aborted) return
        setDetailError(error.message || 'No se pudo cargar la agenda del barbero')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false)
      })

    return () => controller.abort()
  }, [selectedBarberId])

  function flashSuccess(message) {
    setFeedbackMessage(message)
    setDetailError('')
  }

  function openScheduleModalForDay(dayValue) {
    setScheduleForm({
      dayOfWeek: String(dayValue),
      startTime: '09:00',
      endTime: '13:00',
    })
    setScheduleFormErrors({})
    setDetailError('')
    setIsScheduleModalOpen(true)
  }

  async function handleCreateBarber(event) {
    event.preventDefault()
    setBarberFormErrors({})
    setBarbersError('')

    const parsed = createBarberSchema.safeParse(barberForm)
    if (!parsed.success) {
      setBarberFormErrors(mapZodIssues(parsed.error.issues))
      return
    }

    setSavingBarber(true)
    try {
      const { barber } = await createBarberRequest(parsed.data)
      setBarbers((prev) => [barber, ...prev])
      setLoadingDetail(true)
      setSelectedBarberId(barber.id)
      setBarberForm({ fullName: '', email: '', phone: '', password: '' })
      setIsBarberModalOpen(false)
      flashSuccess(`Barbero "${barber.fullName}" registrado correctamente.`)
    } catch (error) {
      setBarbersError(error.message || 'No se pudo registrar el barbero')
    } finally {
      setSavingBarber(false)
    }
  }

  async function handleCreateSchedule(event) {
    event.preventDefault()
    if (!selectedBarberId) return
    setScheduleFormErrors({})
    setDetailError('')
    setFeedbackMessage('')

    const parsed = createScheduleSchema.safeParse(scheduleForm)
    if (!parsed.success) {
      setScheduleFormErrors(mapZodIssues(parsed.error.issues))
      return
    }

    setSavingSchedule(true)
    try {
      const { schedule } = await createScheduleRequest(selectedBarberId, parsed.data)
      setSchedules((prev) =>
        [...prev, schedule].sort((a, b) =>
          a.dayOfWeek !== b.dayOfWeek
            ? a.dayOfWeek - b.dayOfWeek
            : a.startTime.localeCompare(b.startTime)
        )
      )
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === selectedBarberId
            ? { ...b, schedulesCount: b.schedulesCount + 1 }
            : b
        )
      )
      setIsScheduleModalOpen(false)
      flashSuccess(`Turno agregado el ${DAY_LABELS[schedule.dayOfWeek]} (${schedule.startTime} – ${schedule.endTime}).`)
    } catch (error) {
      setDetailError(error.message || 'No se pudo agregar el turno')
    } finally {
      setSavingSchedule(false)
    }
  }

  async function handleCreateTimeOff(event) {
    event.preventDefault()
    if (!selectedBarberId) return
    setTimeOffFormErrors({})
    setDetailError('')
    setFeedbackMessage('')

    const parsed = createTimeOffSchema.safeParse(timeOffForm)
    if (!parsed.success) {
      setTimeOffFormErrors(mapZodIssues(parsed.error.issues))
      return
    }

    const payload = {
      startAt: new Date(parsed.data.startAt).toISOString(),
      endAt: new Date(parsed.data.endAt).toISOString(),
      reason: parsed.data.reason,
    }

    setSavingTimeOff(true)
    try {
      const { timeOff } = await createTimeOffRequest(selectedBarberId, payload)
      setTimeOffList((prev) =>
        [...prev, timeOff].sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
      )
      if (new Date(timeOff.endAt) >= new Date()) {
        setBarbers((prev) =>
          prev.map((b) =>
            b.id === selectedBarberId
              ? { ...b, upcomingTimeOffCount: b.upcomingTimeOffCount + 1 }
              : b
          )
        )
      }
      setTimeOffForm({ startAt: '', endAt: '', reason: '' })
      setIsTimeOffModalOpen(false)
      flashSuccess('Bloqueo / descanso registrado correctamente.')
    } catch (error) {
      setDetailError(error.message || 'No se pudo registrar el bloqueo')
    } finally {
      setSavingTimeOff(false)
    }
  }

  async function executeConfirmedAction() {
    if (!confirmState) return
    setConfirmLoading(true)
    setDetailError('')
    setBarbersError('')

    try {
      if (confirmState.type === 'toggle-status') {
        const barber = confirmState.payload
        const { barber: updated } = await updateBarberStatusRequest(barber.id, !barber.isActive)
        setBarbers((prev) =>
          prev.map((item) =>
            item.id === updated.id ? { ...item, isActive: updated.isActive } : item
          )
        )
        flashSuccess(
          updated.isActive ? `${updated.fullName} activado.` : `${updated.fullName} desactivado.`
        )
      } else if (confirmState.type === 'delete-schedule') {
        const item = confirmState.payload
        await deleteScheduleRequest(selectedBarberId, item.id)
        setSchedules((prev) => prev.filter((s) => s.id !== item.id))
        setBarbers((prev) =>
          prev.map((b) =>
            b.id === selectedBarberId
              ? { ...b, schedulesCount: Math.max(0, b.schedulesCount - 1) }
              : b
          )
        )
        flashSuccess('Turno eliminado.')
      } else if (confirmState.type === 'delete-time-off') {
        const item = confirmState.payload
        await deleteTimeOffRequest(selectedBarberId, item.id)
        setTimeOffList((prev) => prev.filter((t) => t.id !== item.id))
        if (new Date(item.endAt) >= new Date()) {
          setBarbers((prev) =>
            prev.map((b) =>
              b.id === selectedBarberId
                ? { ...b, upcomingTimeOffCount: Math.max(0, b.upcomingTimeOffCount - 1) }
                : b
            )
          )
        }
        flashSuccess('Bloqueo eliminado.')
      }
      setConfirmState(null)
    } catch (error) {
      if (confirmState.type === 'toggle-status') {
        setBarbersError(error.message || 'No se pudo actualizar el estado')
      } else {
        setDetailError(error.message || 'No se pudo completar la acción')
      }
      setConfirmState(null)
    } finally {
      setConfirmLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Encabezado */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary">
              Gestión de Equipo
            </p>
            <h1 className="font-display text-2xl font-bold tracking-wide text-text-primary sm:text-3xl">
              Barberos y Horarios
            </h1>
            <p className="text-sm text-text-muted">
              Configura turnos partidos y descansos en máximo 2 clics desde la cuadrícula semanal.
            </p>
          </div>

          {isAdmin && (
            <Button
              onClick={() => {
                setBarberFormErrors({})
                setBarbersError('')
                setIsBarberModalOpen(true)
              }}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Nuevo barbero</span>
            </Button>
          )}
        </div>

        {barbersError && (
          <div
            role="alert"
            className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-sm text-status-danger"
          >
            {barbersError}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
          {/* Columna de equipo */}
          <Card className="space-y-4 h-fit">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                <h2 className="text-base font-semibold text-text-primary">
                  Equipo ({barbers.length})
                </h2>
              </div>
            </div>

            <SearchField
              label="Buscar barbero"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Buscar por nombre o correo..."
            />

            {loadingBarbers ? (
              <p className="py-8 text-center text-sm text-text-muted">Cargando equipo...</p>
            ) : filteredBarbers.length === 0 ? (
              <div className="rounded-xl border border-border-subtle bg-bg-elevated p-6 text-center space-y-1.5">
                <p className="text-sm font-medium text-text-secondary">
                  {searchQuery ? 'Sin coincidencias' : 'Aún no hay barberos'}
                </p>
                <p className="text-xs text-text-muted">
                  {searchQuery
                    ? 'Intenta con otro nombre o limpia la búsqueda.'
                    : 'Crea el primer barbero con el botón "Nuevo barbero".'}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredBarbers.map((barber) => {
                  const isSelected = barber.id === selectedBarberId
                  return (
                    <li key={barber.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (barber.id !== selectedBarberId) {
                            setLoadingDetail(true)
                            setSelectedBarberId(barber.id)
                          }
                          setDetailError('')
                          setFeedbackMessage('')
                        }}
                        className={clsx(
                          'touch-target w-full rounded-xl border p-4 text-left transition-colors cursor-pointer flex items-center gap-3',
                          isSelected
                            ? 'border-border-brand bg-brand-subtle'
                            : 'border-border-subtle bg-bg-elevated hover:bg-bg-hover'
                        )}
                      >
                        <Avatar name={barber.fullName} size="md" active={isSelected} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-text-primary truncate">
                              {barber.fullName}
                            </span>
                            <span
                              className={clsx(
                                'h-2.5 w-2.5 shrink-0 rounded-full',
                                barber.isActive ? 'bg-status-success' : 'bg-status-danger'
                              )}
                              title={barber.isActive ? 'Activo' : 'Inactivo'}
                            />
                          </div>
                          <p className="text-xs text-text-muted truncate">{barber.email}</p>
                          <p className="text-xs text-text-secondary">
                            {barber.schedulesCount} turnos · {barber.upcomingTimeOffCount} bloqueos
                          </p>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {/* Panel de detalle del barbero */}
          <Card accent className="space-y-6">
            {!selectedBarber ? (
              <div className="py-16 text-center space-y-3">
                <CalendarClock className="mx-auto h-10 w-10 text-text-muted" aria-hidden="true" />
                <p className="text-sm text-text-muted">
                  Selecciona un barbero para ver su cuadrícula semanal y descansos.
                </p>
              </div>
            ) : (
              <>
                {/* Cabecera del barbero */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
                  <div className="flex items-center gap-4 min-w-0">
                    <Avatar name={selectedBarber.fullName} size="lg" active />
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="font-display text-xl font-bold tracking-wide text-text-primary truncate">
                        {selectedBarber.fullName}
                      </h2>
                      <p className="text-sm text-text-muted truncate">
                        {selectedBarber.email}
                        {selectedBarber.phone ? ` · ${selectedBarber.phone}` : ''}
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <StatusSwitch
                      checked={selectedBarber.isActive}
                      label={
                        selectedBarber.isActive
                          ? `Desactivar a ${selectedBarber.fullName}`
                          : `Activar a ${selectedBarber.fullName}`
                      }
                      onChange={() =>
                        setConfirmState({
                          type: 'toggle-status',
                          payload: selectedBarber,
                          title: selectedBarber.isActive
                            ? 'Desactivar barbero'
                            : 'Activar barbero',
                          message: selectedBarber.isActive
                            ? `¿Deseas desactivar a ${selectedBarber.fullName}? No aparecerá disponible para nuevas citas hasta que lo reactives.`
                            : `¿Deseas activar nuevamente a ${selectedBarber.fullName}?`,
                          confirmLabel: selectedBarber.isActive ? 'Desactivar' : 'Activar',
                          variant: selectedBarber.isActive ? 'danger' : 'primary',
                        })
                      }
                    />
                  )}
                </div>

                {/* Tabs + CTA rápido */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div
                    role="tablist"
                    aria-label="Configuración de disponibilidad"
                    className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'schedules'}
                      onClick={() => {
                        setActiveTab('schedules')
                        setDetailError('')
                        setFeedbackMessage('')
                      }}
                      className={clsx(
                        'touch-target inline-flex items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer',
                        activeTab === 'schedules'
                          ? 'bg-brand-primary text-text-on-brand font-semibold'
                          : 'text-text-secondary hover:text-text-primary'
                      )}
                    >
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <span>Turnos</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'time-off'}
                      onClick={() => {
                        setActiveTab('time-off')
                        setDetailError('')
                        setFeedbackMessage('')
                      }}
                      className={clsx(
                        'touch-target inline-flex items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer',
                        activeTab === 'time-off'
                          ? 'bg-brand-primary text-text-on-brand font-semibold'
                          : 'text-text-secondary hover:text-text-primary'
                      )}
                    >
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      <span>Bloqueos</span>
                    </button>
                  </div>

                  {canEditSelected && activeTab === 'schedules' && (
                    <div className="flex items-center gap-2">
                      <TimeFormatToggle compact />
                      <Button onClick={() => openScheduleModalForDay(1)}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Agregar turno</span>
                      </Button>
                    </div>
                  )}

                  {canEditSelected && activeTab === 'time-off' && (
                    <Button
                      onClick={() => {
                        setTimeOffFormErrors({})
                        setDetailError('')
                        setIsTimeOffModalOpen(true)
                      }}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Registrar bloqueo</span>
                    </Button>
                  )}
                </div>

                {detailError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-sm text-status-danger"
                  >
                    {detailError}
                  </div>
                )}

                {feedbackMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-status-success/40 bg-status-success/10 px-4 py-3 text-sm text-status-success"
                  >
                    {feedbackMessage}
                  </div>
                )}

                {loadingDetail ? (
                  <p className="py-10 text-center text-sm text-text-muted">Cargando agenda...</p>
                ) : activeTab === 'schedules' ? (
                  /* Cuadrícula semanal visual */
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {DAY_OPTIONS.map((day) => {
                      const items = schedulesByDay.get(day.value) || []
                      return (
                        <div
                          key={day.value}
                          className="flex flex-col rounded-2xl border border-border-subtle bg-bg-elevated p-4 gap-3"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                            <h3 className="text-sm font-semibold text-text-primary">
                              {day.label}
                            </h3>
                            <span className="rounded-full bg-bg-surface px-2.5 py-0.5 text-[11px] font-medium text-text-muted border border-border-subtle">
                              {items.length}
                            </span>
                          </div>

                          <div className="flex-1 space-y-2.5">
                            {items.length === 0 ? (
                              <p className="rounded-xl border border-dashed border-border-subtle px-3 py-4 text-center text-xs text-text-muted">
                                Día libre
                              </p>
                            ) : (
                              items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between gap-2 rounded-xl border border-border-brand bg-brand-subtle pl-3 pr-1 py-1"
                                >
                                  <span className="text-xs font-semibold text-brand-primary tabular-nums whitespace-nowrap">
                                    {formatHHMM(item.startTime)} – {formatHHMM(item.endTime)}
                                  </span>
                                  {canEditSelected && (
                                    <IconButton
                                      label={`Eliminar turno ${day.label} ${formatHHMM(item.startTime)} a ${formatHHMM(item.endTime)}`}
                                      variant="ghost"
                                      onClick={() =>
                                        setConfirmState({
                                          type: 'delete-schedule',
                                          payload: item,
                                          title: 'Eliminar turno',
                                          message: `¿Seguro que deseas eliminar el turno del ${day.label} (${formatHHMM(item.startTime)} – ${formatHHMM(item.endTime)})?`,
                                          confirmLabel: 'Eliminar',
                                          variant: 'danger',
                                        })
                                      }
                                    >
                                      <Trash2 className="h-4 w-4 text-status-danger" aria-hidden="true" />
                                    </IconButton>
                                  )}
                                </div>
                              ))
                            )}
                          </div>

                          {canEditSelected && (
                            <Button
                              variant="secondary"
                              onClick={() => openScheduleModalForDay(day.value)}
                              className="w-full"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                              <span>Turno</span>
                            </Button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  /* Bloqueos y descansos con patrón diagonal */
                  <div className="space-y-4">
                    {timeOffList.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border-subtle bg-bg-elevated bg-break-pattern p-10 text-center space-y-2">
                        <CalendarClock className="mx-auto h-8 w-8 text-text-muted" aria-hidden="true" />
                        <p className="text-sm font-medium text-text-secondary">
                          Sin bloqueos ni descansos puntuales
                        </p>
                        <p className="text-xs text-text-muted">
                          Úsalos para almuerzos, incapacidades o ausencias fuera del horario semanal.
                        </p>
                      </div>
                    ) : (
                      <ul className="grid gap-4 sm:grid-cols-2">
                        {timeOffList.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-start justify-between gap-3 rounded-2xl border border-border-subtle bg-bg-elevated bg-break-pattern p-4"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <span className="inline-block rounded-full bg-bg-surface border border-border-subtle px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                                Bloqueo
                              </span>
                              <p className="text-sm font-semibold text-text-primary">
                                {formatDateTime(item.startAt)}
                              </p>
                              <p className="text-xs text-text-muted">
                                Hasta: {formatDateTime(item.endAt)}
                              </p>
                              <p className="text-sm text-text-secondary pt-1">
                                {item.reason || 'Sin motivo especificado'}
                              </p>
                            </div>

                            {canEditSelected && (
                              <IconButton
                                label={`Eliminar bloqueo ${item.reason || 'sin motivo'}`}
                                variant="danger"
                                onClick={() =>
                                  setConfirmState({
                                    type: 'delete-time-off',
                                    payload: item,
                                    title: 'Eliminar bloqueo',
                                    message: `¿Deseas eliminar el bloqueo "${item.reason || 'Sin motivo especificado'}"?`,
                                    confirmLabel: 'Eliminar',
                                    variant: 'danger',
                                  })
                                }
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </IconButton>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      </div>

      {/* Modal: Nuevo barbero */}
      <Modal
        isOpen={isBarberModalOpen}
        onClose={() => setIsBarberModalOpen(false)}
        title="Registrar nuevo barbero"
        description="Crea la cuenta de acceso para el barbero en la sede principal."
      >
        <form onSubmit={handleCreateBarber} noValidate className="space-y-4">
          <Input
            label="Nombre completo"
            value={barberForm.fullName}
            onChange={(e) => setBarberForm((p) => ({ ...p, fullName: e.target.value }))}
            error={barberFormErrors.fullName}
            placeholder="Ej. Santiago Ríos"
            required
          />
          <Input
            label="Correo electrónico"
            type="email"
            value={barberForm.email}
            onChange={(e) => setBarberForm((p) => ({ ...p, email: e.target.value }))}
            error={barberFormErrors.email}
            placeholder="santiago@dragonbarber.com"
            required
          />
          <Input
            label="Teléfono (opcional)"
            type="tel"
            value={barberForm.phone}
            onChange={(e) => setBarberForm((p) => ({ ...p, phone: e.target.value }))}
            error={barberFormErrors.phone}
            placeholder="+57 300 000 0000"
          />
          <Input
            label="Contraseña inicial"
            type="password"
            value={barberForm.password}
            onChange={(e) => setBarberForm((p) => ({ ...p, password: e.target.value }))}
            error={barberFormErrors.password}
            placeholder="Mínimo 8 caracteres"
            required
          />

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsBarberModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={savingBarber}>
              Guardar barbero
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Agregar turno semanal */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Agregar turno semanal"
        description="Puedes registrar varios turnos el mismo día para horarios partidos (mañana/tarde)."
      >
        <form onSubmit={handleCreateSchedule} noValidate className="space-y-4">
          <Select
            label="Día de la semana"
            value={scheduleForm.dayOfWeek}
            onChange={(e) => setScheduleForm((p) => ({ ...p, dayOfWeek: e.target.value }))}
            error={scheduleFormErrors.dayOfWeek}
          >
            {DAY_OPTIONS.map((day) => (
              <option key={day.value} value={day.value}>
                {day.label}
              </option>
            ))}
          </Select>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Hora de inicio"
              type="time"
              value={scheduleForm.startTime}
              onChange={(e) => setScheduleForm((p) => ({ ...p, startTime: e.target.value }))}
              error={scheduleFormErrors.startTime}
              required
            />
            <Input
              label="Hora de fin"
              type="time"
              value={scheduleForm.endTime}
              onChange={(e) => setScheduleForm((p) => ({ ...p, endTime: e.target.value }))}
              error={scheduleFormErrors.endTime}
              required
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsScheduleModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={savingSchedule}>
              Guardar turno
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Registrar bloqueo */}
      <Modal
        isOpen={isTimeOffModalOpen}
        onClose={() => setIsTimeOffModalOpen(false)}
        title="Registrar bloqueo o descanso"
        description="Este intervalo quedará bloqueado para nuevas citas en el motor de disponibilidad."
      >
        <form onSubmit={handleCreateTimeOff} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Desde"
              type="datetime-local"
              value={timeOffForm.startAt}
              onChange={(e) => setTimeOffForm((p) => ({ ...p, startAt: e.target.value }))}
              error={timeOffFormErrors.startAt}
              required
            />
            <Input
              label="Hasta"
              type="datetime-local"
              value={timeOffForm.endAt}
              onChange={(e) => setTimeOffForm((p) => ({ ...p, endAt: e.target.value }))}
              error={timeOffFormErrors.endAt}
              required
            />
          </div>

          <Input
            label="Motivo (opcional)"
            type="text"
            placeholder="Ej. Almuerzo, permiso médico, capacitación"
            value={timeOffForm.reason}
            onChange={(e) => setTimeOffForm((p) => ({ ...p, reason: e.target.value }))}
            error={timeOffFormErrors.reason}
          />

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsTimeOffModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={savingTimeOff}>
              Registrar bloqueo
            </Button>
          </div>
        </form>
      </Modal>

      {/* Diálogo de confirmación */}
      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={executeConfirmedAction}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirmar'}
        variant={confirmState?.variant || 'danger'}
        isLoading={confirmLoading}
      />
    </AppLayout>
  )
}
