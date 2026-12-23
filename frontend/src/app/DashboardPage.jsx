import { useEffect, useState } from 'react'
import {
  Calendar,
  CreditCard,
  Database,
  LogOut,
  Scissors,
  ShieldCheck,
  Users,
} from 'lucide-react'
import dragonLogo from '@/assets/dragon-barber-logo.jpg'
import { healthRequest } from '@/features/auth/api/auth.api.js'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { Button, Card } from '@/shared/ui/index.js'

const ROLE_LABELS = {
  admin: 'Administrador',
  barber: 'Barbero',
  client: 'Cliente',
}

const ROADMAP_MODULES = [
  {
    title: 'Barberos y Horarios',
    owner: 'LT (Fabián)',
    description: 'Turnos semanales, descansos y bloqueos puntuales.',
    icon: Users,
  },
  {
    title: 'Agenda y Disponibilidad',
    owner: 'LT (Fabián)',
    description: 'Cálculo de huecos reales sin cruces (online + manual).',
    icon: Calendar,
  },
  {
    title: 'Catálogo de Servicios',
    owner: 'Juan José Tejada',
    description: 'Duración exacta, precios en centavos y estado activo.',
    icon: Scissors,
  },
  {
    title: 'Clientes y Caja',
    owner: 'Juan José Tejada',
    description: 'Historial de citas, cobros y exportación PDF/Excel.',
    icon: CreditCard,
  },
]

export function DashboardPage() {
  const { user, logout } = useAuth()
  const [health, setHealth] = useState({ status: 'checking', db: '...' })
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true
    healthRequest()
      .then((data) => {
        if (active) setHealth(data)
      })
      .catch(() => {
        if (active) setHealth({ status: 'error', db: 'disconnected' })
      })
    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-app text-text-primary">
      <header className="border-b border-border-subtle bg-bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={dragonLogo}
              alt="Dragon Barber"
              className="h-12 w-auto rounded-lg border border-border-subtle object-cover"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-text-primary">
                Dragon Barber
              </h1>
              <p className="text-xs text-text-muted">Panel de Gestión — Fase 1</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-text-primary">{user?.fullName}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-subtle px-2.5 py-0.5 text-xs font-medium text-brand-primary">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
            </div>

            <Button variant="secondary" onClick={handleLogout} isLoading={loggingOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Card accent className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-text-primary">
              Conexión Full-Stack Verificada
            </h2>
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
              Módulos de Fase 2 (Trabajo en paralelo)
            </h2>
            <p className="text-sm text-text-muted">
              Cimientos listos para implementar cada feature de forma independiente.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {ROADMAP_MODULES.map((mod) => {
              const Icon = mod.icon
              return (
                <Card key={mod.title} className="flex items-start gap-4">
                  <div className="touch-target flex shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-text-primary">
                        {mod.title}
                      </h3>
                      <span className="rounded-md bg-bg-elevated px-2 py-0.5 text-xs text-text-muted border border-border-subtle">
                        {mod.owner}
                      </span>
                    </div>
                    <p className="text-sm text-text-muted">{mod.description}</p>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
