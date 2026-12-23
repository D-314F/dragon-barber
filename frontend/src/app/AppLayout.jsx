import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { Home, LogOut, ShieldCheck, Users } from 'lucide-react'
import dragonLogo from '@/assets/dragon-barber-logo.jpg'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { Button } from '@/shared/ui/index.js'

const ROLE_LABELS = {
  admin: 'Administrador',
  barber: 'Barbero',
  client: 'Cliente',
}

export function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  const canManageBarbers = user?.role === 'admin' || user?.role === 'barber'

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-app text-text-primary flex flex-col">
      <header className="border-b border-border-subtle bg-bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="flex items-center gap-3 rounded-lg">
              <img
                src={dragonLogo}
                alt="Dragon Barber"
                className="h-12 w-auto rounded-lg border border-border-subtle object-cover"
              />
              <div>
                <p className="text-lg font-bold tracking-tight text-text-primary leading-tight">
                  Dragon Barber
                </p>
                <p className="text-xs text-text-muted">Panel de Gestión</p>
              </div>
            </NavLink>

            <nav aria-label="Navegación principal" className="flex items-center gap-2">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  clsx(
                    'touch-target inline-flex items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-subtle text-brand-primary border border-border-brand'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  )
                }
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Inicio</span>
              </NavLink>

              {canManageBarbers && (
                <NavLink
                  to="/barbers"
                  className={({ isActive }) =>
                    clsx(
                      'touch-target inline-flex items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-subtle text-brand-primary border border-border-brand'
                        : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                    )
                  }
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Barberos y Horarios</span>
                </NavLink>
              )}
            </nav>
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  )
}
