import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import {
  Calendar,
  CreditCard,
  Home,
  LogOut,
  Scissors,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import {
  Avatar,
  BrandMark,
  Button,
  IconButton,
  ThemeToggle,
  TimeFormatToggle,
} from '@/shared/ui/index.js'

const ROLE_LABELS = {
  admin: 'Administrador',
  barber: 'Barbero',
  client: 'Cliente',
}

const UPCOMING_NAV = [
  { label: 'Servicios', badge: 'Sprint 1', icon: Scissors },
  { label: 'Clientes y Caja', badge: 'Sprint 3', icon: CreditCard },
]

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
    <div className="min-h-screen bg-bg-app bg-ambient-glow text-text-primary flex flex-col lg:flex-row">
      {/* Sidebar fija en escritorio */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-border-subtle bg-bg-surface/95 backdrop-blur-md">
        <div className="flex h-20 items-center border-b border-border-subtle px-6">
          <NavLink to="/" className="rounded-xl">
            <BrandMark variant="compact" />
          </NavLink>
        </div>

        <nav aria-label="Navegación lateral" className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          <div className="space-y-2">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-text-muted">
              Operación
            </p>

            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                clsx(
                  'touch-target flex items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-subtle text-brand-primary border border-border-brand'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-transparent'
                )
              }
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Inicio</span>
            </NavLink>

            <NavLink
              to="/appointments"
              className={({ isActive }) =>
                clsx(
                  'touch-target flex items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-subtle text-brand-primary border border-border-brand'
                    : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-transparent'
                )
              }
            >
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Agenda</span>
            </NavLink>

            {canManageBarbers && (
              <NavLink
                to="/barbers"
                className={({ isActive }) =>
                  clsx(
                    'touch-target flex items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-subtle text-brand-primary border border-border-brand'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-transparent'
                  )
                }
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Barberos y Horarios</span>
              </NavLink>
            )}
          </div>

          <div className="space-y-2">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-text-muted">
              Próximamente
            </p>

            {UPCOMING_NAV.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  aria-disabled="true"
                  className="touch-target flex items-center justify-between gap-2 rounded-xl px-4 text-sm text-text-muted opacity-70"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span className="rounded-md border border-border-subtle bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                    {item.badge}
                  </span>
                </div>
              )
            })}
          </div>
        </nav>

        <div className="border-t border-border-subtle p-4 space-y-3">
          <div className="space-y-2">
            <ThemeToggle />
            <TimeFormatToggle />
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3 flex items-center gap-3">
            <Avatar name={user?.fullName} size="md" active />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-primary truncate">
                {user?.fullName}
              </p>
              <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-brand-primary">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={handleLogout}
            isLoading={loggingOut}
            className="w-full"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </Button>
        </div>
      </aside>

      {/* Header compacto móvil / tablet */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border-subtle bg-glass-surface px-4 py-3 backdrop-blur-md lg:hidden">
        <NavLink to="/" className="rounded-xl">
          <BrandMark variant="compact" />
        </NavLink>

        <div className="flex items-center gap-2">
          <TimeFormatToggle compact />
          <ThemeToggle compact />
          <IconButton
            label="Cerrar sesión"
            variant="secondary"
            onClick={handleLogout}
            isLoading={loggingOut}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      {/* Contenido principal con espacio para dock inferior en móvil */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          {children}
        </main>

        <footer className="hidden lg:block border-t border-border-subtle px-8 py-4 text-xs text-text-muted">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <span>Dragon Barber Studio · Gestión de barbería</span>
            <span>Sede Principal · MD3 Accessible</span>
          </div>
        </footer>
      </div>

      {/* Floating Bottom Navigation Dock (móvil / tablet) */}
      <nav
        aria-label="Accesos rápidos móviles"
        className="fixed bottom-4 inset-x-4 z-30 mx-auto max-w-md rounded-2xl border border-border-brand bg-glass-surface p-1.5 backdrop-blur-md shadow-elevated lg:hidden"
      >
        <div
          className={clsx(
            'grid gap-1.5',
            canManageBarbers ? 'grid-cols-3' : 'grid-cols-2'
          )}
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              clsx(
                'touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs sm:text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-primary text-text-on-brand font-semibold'
                  : 'text-text-secondary hover:bg-bg-elevated'
              )
            }
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Inicio</span>
          </NavLink>

          <NavLink
            to="/appointments"
            className={({ isActive }) =>
              clsx(
                'touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs sm:text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-primary text-text-on-brand font-semibold'
                  : 'text-text-secondary hover:bg-bg-elevated'
              )
            }
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>Agenda</span>
          </NavLink>

          {canManageBarbers && (
            <NavLink
              to="/barbers"
              className={({ isActive }) =>
                clsx(
                  'touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs sm:text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-primary text-text-on-brand font-semibold'
                    : 'text-text-secondary hover:bg-bg-elevated'
                )
              }
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Barberos</span>
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  )
}
