import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  Clock,
  CreditCard,
  Database,
  Scissors,
  Users,
} from 'lucide-react'
import { healthRequest } from '@/features/auth/api/auth.api.js'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { listBarbersRequest } from '@/features/barbers/api/barbers.api.js'
import { Card } from '@/shared/ui/index.js'
import { AppLayout } from './AppLayout.jsx'

const ROADMAP_MODULES = [
  {
    title: 'Barberos y Horarios',
    owner: 'LT (Fabián)',
    description: 'Gestiona tu equipo, turnos semanales partidos y descansos puntuales.',
    icon: Users,
    to: '/barbers',
    roles: ['admin', 'barber'],
    status: 'Disponible',
  },
  {
    title: 'Catálogo de Servicios',
    owner: 'Juan José Tejada',
    description: 'Duración exacta en minutos, precios en centavos y disponibilidad.',
    icon: Scissors,
    status: 'Sprint 1',
  },
  {
    title: 'Agenda y Disponibilidad',
    owner: 'LT (Fabián)',
    description: 'Cálculo real de espacios libres evitando cruces y dobles reservas.',
    icon: Calendar,
    status: 'Sprint 2',
  },
  {
    title: 'Clientes y Caja',
    owner: 'Juan José Tejada',
    description: 'Historial de atención, cobros diarios y exportación PDF/Excel.',
    icon: CreditCard,
    status: 'Sprint 3',
  },
]

export function DashboardPage() {
  const { user } = useAuth()
  const isStaff = user?.role === 'admin' || user?.role === 'barber'
  const [health, setHealth] = useState({ status: 'checking', db: '...' })
  const [stats, setStats] = useState({
    activeBarbers: 0,
    totalBarbers: 0,
    totalSchedules: 0,
    upcomingTimeOff: 0,
    loaded: false,
  })

  useEffect(() => {
    const controller = new AbortController()

    healthRequest()
      .then((data) => {
        if (!controller.signal.aborted) setHealth(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth({ status: 'error', db: 'disconnected' })
      })

    if (isStaff) {
      listBarbersRequest({ includeInactive: user?.role === 'admin', signal: controller.signal })
        .then((data) => {
          if (controller.signal.aborted) return
          const list = data.barbers || []
          const activeBarbers = list.filter((b) => b.isActive).length
          const totalSchedules = list.reduce((acc, b) => acc + (b.schedulesCount || 0), 0)
          const upcomingTimeOff = list.reduce((acc, b) => acc + (b.upcomingTimeOffCount || 0), 0)
          setStats({
            activeBarbers,
            totalBarbers: list.length,
            totalSchedules,
            upcomingTimeOff,
            loaded: true,
          })
        })
        .catch(() => {
          // Si falla, las métricas se mantienen en estado base sin bloquear el dashboard
        })
    }

    return () => {
      controller.abort()
    }
  }, [isStaff, user?.role])

  const firstName = user?.fullName?.split(' ')[0] || 'Bienvenido'

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Hero principal */}
        <Card accent glass className="relative overflow-hidden p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-primary">
                Panel de Control · Sede Principal
              </p>
              <h1 className="font-display text-2xl font-bold tracking-wide text-text-primary sm:text-3xl">
                Hola, {firstName}
              </h1>
              <p className="text-sm leading-relaxed text-text-muted">
                Accede en un solo clic a tu operación diaria: horarios del equipo, disponibilidad y estado del servidor.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-3 text-xs font-medium text-text-secondary">
                <Database
                  className={
                    health.db === 'connected'
                      ? 'h-4 w-4 text-status-success'
                      : 'h-4 w-4 text-status-warning'
                  }
                  aria-hidden="true"
                />
                <span>
                  BD:{' '}
                  <strong className="text-text-primary">
                    {health.db === 'connected' ? 'Neon conectada' : health.db}
                  </strong>
                </span>
              </div>

              {isStaff && (
                <Link
                  to="/barbers"
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-text-on-brand transition-colors hover:bg-brand-primary-hover"
                >
                  <span>Gestionar Barberos</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* Tarjetas KPI reales */}
        {isStaff && (
          <section aria-label="Indicadores operativos" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Barberos activos
                </span>
                <Users className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              </div>
              <p className="font-display text-3xl font-bold text-brand-primary">
                {stats.loaded ? `${stats.activeBarbers} / ${stats.totalBarbers}` : '—'}
              </p>
              <p className="text-xs text-text-muted">Disponibles en la sede principal</p>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Turnos activos
                </span>
                <Clock className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              </div>
              <p className="font-display text-3xl font-bold text-brand-primary">
                {stats.loaded ? stats.totalSchedules : '—'}
              </p>
              <p className="text-xs text-text-muted">Bloques semanales configurados</p>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Bloqueos próximos
                </span>
                <CalendarClock className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              </div>
              <p className="font-display text-3xl font-bold text-brand-primary">
                {stats.loaded ? stats.upcomingTimeOff : '—'}
              </p>
              <p className="text-xs text-text-muted">Descansos y ausencias activas</p>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Estado API
                </span>
                <Database className="h-4 w-4 text-status-success" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl font-bold text-text-primary uppercase">
                {health.status === 'ok' ? 'En línea' : health.status}
              </p>
              <p className="text-xs text-text-muted">Express + PostgreSQL Neon</p>
            </Card>
          </section>
        )}

        {/* Módulos de operación */}
        <section aria-labelledby="modules-heading" className="space-y-5">
          <div>
            <h2
              id="modules-heading"
              className="font-display text-xl font-bold tracking-wide text-text-primary"
            >
              Módulos de Dragon Barber
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Navegación directa en máximo 2 clics según tu rol.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {ROADMAP_MODULES.map((mod) => {
              const Icon = mod.icon
              const canOpen = Boolean(mod.to && (!mod.roles || mod.roles.includes(user?.role)))

              return (
                <Card
                  key={mod.title}
                  accent={canOpen}
                  className="flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="touch-target flex shrink-0 items-center justify-center rounded-2xl border border-border-brand bg-brand-subtle text-brand-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-text-primary">
                          {mod.title}
                        </h3>
                        <span
                          className={
                            mod.status === 'Disponible'
                              ? 'rounded-full bg-status-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-status-success'
                              : 'rounded-full border border-border-subtle bg-bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-text-muted'
                          }
                        >
                          {mod.status}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-brand-primary">
                        Responsable: {mod.owner}
                      </p>
                      <p className="text-sm leading-relaxed text-text-muted">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  {canOpen && (
                    <Link
                      to={mod.to}
                      className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-text-on-brand transition-colors hover:bg-brand-primary-hover"
                    >
                      <span>Abrir módulo</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </Card>
              )
            })}
          </div>
        </section>
      </div>
    </AppLayout>
  )
}
