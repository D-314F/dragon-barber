import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import {
  CalendarClock,
  Clock,
  Power,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { AppLayout } from '@/app/AppLayout.jsx'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { Button, Card, Input, Select } from '@/shared/ui/index.js'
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

function formatDateTime(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function BarbersPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [barbers, setBarbers] = useState([])
  const [selectedBarberId, setSelectedBarberId] = useState(null)
  const [loadingBarbers, setLoadingBarbers] = useState(true)
  const [barbersError, setBarbersError] = useState('')

  const [activeTab, setActiveTab] = useState('schedules')
  const [schedules, setSchedules] = useState([])
  const [timeOffList, setTimeOffList] = useState([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  // Formulario nuevo barbero
  const [showNewBarberForm, setShowNewBarberForm] = useState(false)
  const [barberForm, setBarberForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })
  const [barberFormErrors, setBarberFormErrors] = useState({})
  const [savingBarber, setSavingBarber] = useState(false)

  // Formulario nuevo turno
  const [scheduleForm, setScheduleForm] = useState({
    dayOfWeek: '1',
    startTime: '09:00',
    endTime: '13:00',
  })
  const [scheduleFormErrors, setScheduleFormErrors] = useState({})
  const [savingSchedule, setSavingSchedule] = useState(false)

  // Formulario nuevo bloqueo
  const [timeOffForm, setTimeOffForm] = useState({
    startAt: '',
    endAt: '',
    reason: '',
  })
  const [timeOffFormErrors, setTimeOffFormErrors] = useState({})
  const [savingTimeOff, setSavingTimeOff] = useState(false)

  const [updatingStatusId, setUpdatingStatusId] = useState(null)
  const [deletingItemId, setDeletingItemId] = useState(null)

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) ?? null,
    [barbers, selectedBarberId]
  )

  const canEditSelected =
    Boolean(selectedBarber) && (isAdmin || selectedBarber.id === user?.id)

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
      setSelectedBarberId(barber.id)
      setBarberForm({ fullName: '', email: '', phone: '', password: '' })
      setShowNewBarberForm(false)
      flashSuccess(`Barbero "${barber.fullName}" registrado correctamente.`)
    } catch (error) {
      setBarbersError(error.message || 'No se pudo registrar el barbero')
    } finally {
      setSavingBarber(false)
    }
  }

  async function handleToggleStatus(barber) {
    setUpdatingStatusId(barber.id)
    setBarbersError('')
    try {
      const { barber: updated } = await updateBarberStatusRequest(barber.id, !barber.isActive)
      setBarbers((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...item, isActive: updated.isActive }
            : item
        )
      )
      flashSuccess(
        updated.isActive
          ? `${updated.fullName} activado.`
          : `${updated.fullName} desactivado.`
      )
    } catch (error) {
      setBarbersError(error.message || 'No se pudo actualizar el estado')
    } finally {
      setUpdatingStatusId(null)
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
      flashSuccess('Turno semanal agregado correctamente.')
    } catch (error) {
      setDetailError(error.message || 'No se pudo agregar el turno')
    } finally {
      setSavingSchedule(false)
    }
  }

  async function handleDeleteSchedule(scheduleId) {
    if (!selectedBarberId) return
    setDeletingItemId(scheduleId)
    setDetailError('')
    setFeedbackMessage('')

    try {
      await deleteScheduleRequest(selectedBarberId, scheduleId)
      setSchedules((prev) => prev.filter((item) => item.id !== scheduleId))
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === selectedBarberId
            ? { ...b, schedulesCount: Math.max(0, b.schedulesCount - 1) }
            : b
        )
      )
      flashSuccess('Turno eliminado.')
    } catch (error) {
      setDetailError(error.message || 'No se pudo eliminar el turno')
    } finally {
      setDeletingItemId(null)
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
      flashSuccess('Bloqueo / descanso registrado correctamente.')
    } catch (error) {
      setDetailError(error.message || 'No se pudo registrar el bloqueo')
    } finally {
      setSavingTimeOff(false)
    }
  }

  async function handleDeleteTimeOff(item) {
    if (!selectedBarberId) return
    setDeletingItemId(item.id)
    setDetailError('')
    setFeedbackMessage('')

    try {
      await deleteTimeOffRequest(selectedBarberId, item.id)
      setTimeOffList((prev) => prev.filter((entry) => entry.id !== item.id))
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
    } catch (error) {
      setDetailError(error.message || 'No se pudo eliminar el bloqueo')
    } finally {
      setDeletingItemId(null)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Barberos y Horarios
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Administra el equipo, los turnos semanales (incluidos turnos partidos) y los descansos o bloqueos puntuales.
            </p>
          </div>

          {isAdmin && (
            <Button
              variant={showNewBarberForm ? 'secondary' : 'primary'}
              onClick={() => {
                setShowNewBarberForm((prev) => !prev)
                setBarberFormErrors({})
                setBarbersError('')
              }}
            >
              {showNewBarberForm ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Cerrar formulario</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Nuevo barbero</span>
                </>
              )}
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

        {isAdmin && showNewBarberForm && (
          <Card accent className="space-y-4">
            <h2 className="text-lg font-semibold text-text-primary">
              Registrar nuevo barbero
            </h2>
            <form onSubmit={handleCreateBarber} noValidate className="grid gap-4 sm:grid-cols-2">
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
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowNewBarberForm(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" isLoading={savingBarber}>
                  Guardar barbero
                </Button>
              </div>
            </form>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <Card className="space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold text-text-primary">
                Equipo ({barbers.length})
              </h2>
            </div>

            {loadingBarbers ? (
              <p className="py-6 text-center text-sm text-text-muted">Cargando barberos...</p>
            ) : barbers.length === 0 ? (
              <div className="rounded-xl border border-border-subtle bg-bg-elevated p-6 text-center space-y-2">
                <p className="text-sm font-medium text-text-secondary">
                  Aún no hay barberos registrados
                </p>
                {isAdmin && (
                  <p className="text-xs text-text-muted">
                    Usa el botón &ldquo;Nuevo barbero&rdquo; para crear el primero.
                  </p>
                )}
              </div>
            ) : (
              <ul className="space-y-3">
                {barbers.map((barber) => {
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
                          'touch-target w-full rounded-xl border p-4 text-left transition-colors cursor-pointer space-y-2',
                          isSelected
                            ? 'border-border-brand bg-brand-subtle'
                            : 'border-border-subtle bg-bg-elevated hover:bg-bg-hover'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-text-primary truncate">
                            {barber.fullName}
                          </span>
                          <span
                            className={clsx(
                              'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
                              barber.isActive
                                ? 'bg-status-success/15 text-status-success'
                                : 'bg-status-danger/15 text-status-danger'
                            )}
                          >
                            {barber.isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>

                        <p className="text-xs text-text-muted truncate">{barber.email}</p>

                        <div className="flex items-center gap-3 text-xs text-text-secondary">
                          <span>{barber.schedulesCount} turnos</span>
                          <span>·</span>
                          <span>{barber.upcomingTimeOffCount} bloqueos</span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card className="space-y-6">
            {!selectedBarber ? (
              <div className="py-12 text-center space-y-2">
                <CalendarClock className="mx-auto h-10 w-10 text-text-muted" aria-hidden="true" />
                <p className="text-sm text-text-muted">
                  Selecciona un barbero para ver y gestionar sus horarios.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-text-primary">
                      {selectedBarber.fullName}
                    </h2>
                    <p className="text-sm text-text-muted">
                      {selectedBarber.email}
                      {selectedBarber.phone ? ` · ${selectedBarber.phone}` : ''}
                    </p>
                  </div>

                  {isAdmin && (
                    <Button
                      variant={selectedBarber.isActive ? 'danger' : 'secondary'}
                      isLoading={updatingStatusId === selectedBarber.id}
                      onClick={() => handleToggleStatus(selectedBarber)}
                    >
                      <Power className="h-4 w-4" aria-hidden="true" />
                      <span>{selectedBarber.isActive ? 'Desactivar' : 'Activar'}</span>
                    </Button>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label="Configuración de disponibilidad"
                  className="grid grid-cols-2 gap-2 rounded-xl bg-bg-elevated p-1 border border-border-subtle"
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
                      'touch-target inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                      activeTab === 'schedules'
                        ? 'bg-brand-primary text-text-on-brand font-semibold'
                        : 'text-text-secondary hover:text-text-primary'
                    )}
                  >
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Turnos semanales</span>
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
                      'touch-target inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                      activeTab === 'time-off'
                        ? 'bg-brand-primary text-text-on-brand font-semibold'
                        : 'text-text-secondary hover:text-text-primary'
                    )}
                  >
                    <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    <span>Bloqueos y descansos</span>
                  </button>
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
                  <p className="py-8 text-center text-sm text-text-muted">Cargando agenda...</p>
                ) : activeTab === 'schedules' ? (
                  <div className="space-y-6">
                    {canEditSelected && (
                      <form
                        onSubmit={handleCreateSchedule}
                        noValidate
                        className="grid gap-4 rounded-xl border border-border-subtle bg-bg-elevated p-4 sm:grid-cols-4 sm:items-end"
                      >
                        <Select
                          label="Día"
                          value={scheduleForm.dayOfWeek}
                          onChange={(e) =>
                            setScheduleForm((p) => ({ ...p, dayOfWeek: e.target.value }))
                          }
                          error={scheduleFormErrors.dayOfWeek}
                        >
                          {DAY_OPTIONS.map((day) => (
                            <option key={day.value} value={day.value}>
                              {day.label}
                            </option>
                          ))}
                        </Select>

                        <Input
                          label="Inicio"
                          type="time"
                          value={scheduleForm.startTime}
                          onChange={(e) =>
                            setScheduleForm((p) => ({ ...p, startTime: e.target.value }))
                          }
                          error={scheduleFormErrors.startTime}
                          required
                        />

                        <Input
                          label="Fin"
                          type="time"
                          value={scheduleForm.endTime}
                          onChange={(e) =>
                            setScheduleForm((p) => ({ ...p, endTime: e.target.value }))
                          }
                          error={scheduleFormErrors.endTime}
                          required
                        />

                        <Button type="submit" isLoading={savingSchedule} className="w-full">
                          Agregar turno
                        </Button>
                      </form>
                    )}

                    {schedules.length === 0 ? (
                      <p className="py-6 text-center text-sm text-text-muted">
                        Sin turnos configurados. Agrega uno arriba (puedes crear turnos partidos mañana/tarde).
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {schedules.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-3"
                          >
                            <div className="flex items-center gap-3">
                              <span className="rounded-lg bg-brand-subtle px-3 py-1.5 text-xs font-semibold text-brand-primary min-w-24 text-center">
                                {DAY_LABELS[item.dayOfWeek]}
                              </span>
                              <span className="text-sm font-medium text-text-primary">
                                {item.startTime} – {item.endTime}
                              </span>
                            </div>

                            {canEditSelected && (
                              <Button
                                variant="danger"
                                isLoading={deletingItemId === item.id}
                                onClick={() => handleDeleteSchedule(item.id)}
                                aria-label={`Eliminar turno ${DAY_LABELS[item.dayOfWeek]} ${item.startTime}-${item.endTime}`}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                <span>Eliminar</span>
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {canEditSelected && (
                      <form
                        onSubmit={handleCreateTimeOff}
                        noValidate
                        className="grid gap-4 rounded-xl border border-border-subtle bg-bg-elevated p-4 sm:grid-cols-2"
                      >
                        <Input
                          label="Desde"
                          type="datetime-local"
                          value={timeOffForm.startAt}
                          onChange={(e) =>
                            setTimeOffForm((p) => ({ ...p, startAt: e.target.value }))
                          }
                          error={timeOffFormErrors.startAt}
                          required
                        />

                        <Input
                          label="Hasta"
                          type="datetime-local"
                          value={timeOffForm.endAt}
                          onChange={(e) =>
                            setTimeOffForm((p) => ({ ...p, endAt: e.target.value }))
                          }
                          error={timeOffFormErrors.endAt}
                          required
                        />

                        <Input
                          label="Motivo (opcional)"
                          type="text"
                          placeholder="Ej. Almuerzo, permiso médico, capacitación"
                          value={timeOffForm.reason}
                          onChange={(e) =>
                            setTimeOffForm((p) => ({ ...p, reason: e.target.value }))
                          }
                          error={timeOffFormErrors.reason}
                          containerClassName="sm:col-span-2"
                        />

                        <div className="sm:col-span-2 flex justify-end">
                          <Button type="submit" isLoading={savingTimeOff}>
                            Registrar bloqueo
                          </Button>
                        </div>
                      </form>
                    )}

                    {timeOffList.length === 0 ? (
                      <p className="py-6 text-center text-sm text-text-muted">
                        No hay bloqueos ni descansos puntuales registrados.
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {timeOffList.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-3"
                          >
                            <div className="space-y-1">
                              <p className="text-sm font-medium text-text-primary">
                                {formatDateTime(item.startAt)} → {formatDateTime(item.endAt)}
                              </p>
                              <p className="text-xs text-text-muted">
                                {item.reason || 'Sin motivo especificado'}
                              </p>
                            </div>

                            {canEditSelected && (
                              <Button
                                variant="danger"
                                isLoading={deletingItemId === item.id}
                                onClick={() => handleDeleteTimeOff(item)}
                                aria-label={`Eliminar bloqueo ${item.reason || 'sin motivo'}`}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                <span>Eliminar</span>
                              </Button>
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
    </AppLayout>
  )
}
