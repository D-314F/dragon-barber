import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  CreditCard,
  Database,
  Scissors,
  Users,
} from 'lucide-react'
import { healthRequest } from '@/features/auth/api/auth.api.js'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { Card } from '@/shared/ui/index.js'
import { AppLayout } from './AppLayout.jsx'

const ROADMAP_MODULES = [
  {
    title: 'Barberos y Horarios',
    owner: 'LT (Fabián)',
    description: 'Turnos semanales, descansos y bloqueos puntuales.',
    icon: Users,
    to: '/barbers',
    roles: ['admin', 'barber'],
    status: 'Disponible',
  },
  {
    title: 'Agenda y Disponibilidad',
    owner: 'LT (Fabián)',
    description: 'Cálculo de huecos reales sin cruces (online + manual).',
    icon: Calendar,
    status: 'Sprint 2',
  },
  {
    title: 'Catálogo de Servicios',
    owner: 'Juan José Tejada',
    description: 'Duración exacta, precios en centavos y estado activo.',
    icon: Scissors,
    status: 'Sprint 1',
  },
  {
    title: 'Clientes y Caja',
    owner: 'Juan José Tejada',
    description: 'Historial de citas, cobros y exportación PDF/Excel.',
    icon: CreditCard,
    status: 'Sprint 3',
  },
]

export function DashboardPage() {
  const { user } = useAuth()
  const [health, setHealth] = useState({ status: 'checking', db: '...' })

  useEffect(() => {
    const controller = new AbortController()
    healthRequest()
      .then((data) => {
        if (!controller.signal.aborted) setHealth(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth({ status: 'error', db: 'disconnected' })
      })
    return () => {
      controller.abort()
    }
  }, [])

  return (
    <AppLayout>
      <div className="space-y-8">
        <Card accent className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-text-primary">
              Conexión Full-Stack Verificada
            </h1>
            <p className="text-sm text-text-muted">
              Sesión autenticada con JWT + cookie HttpOnly y base de datos PostgreSQL en Neon.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2.5 text-sm">
            <Database
              className={
                health.db === 'connected'
                  ? 'h-4 w-4 text-status-success'
                  : 'h-4 w-4 text-status-warning'
              }
              aria-hidden="true"
            />
            <span className="text-text-secondary">
              API: <strong className="text-text-primary">{health.status}</strong> · BD:{' '}
              <strong className="text-text-primary">{health.db}</strong>
            </span>
          </div>
        </Card>

        <section aria-labelledby="modules-heading" className="space-y-4">
          <div>
            <h2 id="modules-heading" className="text-lg font-semibold text-text-primary">
              Módulos de Dragon Barber
            </h2>
            <p className="text-sm text-text-muted">
              Accede a los módulos habilitados para tu rol y sigue el avance por sprints.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {ROADMAP_MODULES.map((mod) => {
              const Icon = mod.icon
              const canOpen = Boolean(mod.to && (!mod.roles || mod.roles.includes(user?.role)))

              return (
                <Card
                  key={mod.title}
                  accent={canOpen}
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="touch-target flex shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-text-primary">
                          {mod.title}
                        </h3>
                        <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-xs text-text-muted border border-border-subtle">
                          {mod.owner}
                        </span>
                        <span
                          className={
                            mod.status === 'Disponible'
                              ? 'rounded-md bg-status-success/15 px-2 py-0.5 text-xs font-medium text-status-success'
                              : 'rounded-md bg-bg-elevated px-2 py-0.5 text-xs text-text-muted border border-border-subtle'
                          }
                        >
                          {mod.status}
                        </span>
                      </div>
                      <p className="text-sm text-text-muted">{mod.description}</p>
                    </div>
                  </div>

                  {canOpen && (
                    <Link
                      to={mod.to}
                      className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-text-on-brand transition-colors hover:bg-brand-primary-hover"
                    >
                      <span>Gestionar módulo</span>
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
