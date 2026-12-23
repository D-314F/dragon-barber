import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import clsx from 'clsx'
import { Eye, EyeOff, Lock, LogIn, UserPlus } from 'lucide-react'
import barberToolsBg from '@/assets/barber-tools-bg.jpg'
import dragonLogo from '@/assets/dragon-barber-logo.jpg'
import { Button, Card, Input, ThemeToggle } from '@/shared/ui/index.js'
import { useAuth } from '../hooks/useAuth.js'
import { loginSchema, registerSchema } from '../schemas/auth.schemas.js'

function mapZodIssues(issues) {
  const fieldErrors = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message
    }
  }
  return fieldErrors
}

export function AuthPage() {
  const { isAuthenticated, isLoading, login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function handleModeChange(nextMode) {
    setMode(nextMode)
    setApiError('')
    setFieldErrors({})
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (apiError) setApiError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setApiError('')
    setFieldErrors({})

    const isLogin = mode === 'login'
    const schema = isLogin ? loginSchema : registerSchema
    const payload = isLogin
      ? { email: form.email, password: form.password }
      : form

    const parsed = schema.safeParse(payload)
    if (!parsed.success) {
      setFieldErrors(mapZodIssues(parsed.error.issues))
      return
    }

    setSubmitting(true)
    try {
      if (isLogin) {
        await login(parsed.data)
      } else {
        await register(parsed.data)
      }
    } catch (error) {
      if (Array.isArray(error?.details)) {
        const backendFields = {}
        for (const item of error.details) {
          if (item.field) backendFields[item.field] = item.message
        }
        setFieldErrors(backendFields)
      }
      setApiError(error?.message || 'No se pudo completar la autenticación')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen bg-bg-app bg-ambient-glow text-text-primary flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <img
        src={barberToolsBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-bg-app/75"
      />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle compact />
      </div>

      <Card accent glass className="relative z-10 w-full max-w-md space-y-6 p-6 sm:p-8">
        <div className="text-center space-y-3">
          <img
            src={dragonLogo}
            alt="Logo oficial de Dragon Barber"
            className="mx-auto h-28 w-auto rounded-2xl border border-border-brand object-cover shadow-lg"
          />
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[0.08em] text-text-primary">
              Dragon Barber
            </h1>
            <p className="mt-1.5 text-sm text-text-muted">
              {mode === 'login'
                ? 'Inicia sesión para gestionar citas y servicios'
                : 'Crea tu cuenta para agendar tu próxima cita'}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Modo de acceso"
          className="grid grid-cols-2 gap-2 rounded-xl bg-bg-elevated p-1 border border-border-subtle"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleModeChange('login')}
            className={clsx(
              'touch-target inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer',
              mode === 'login'
                ? 'bg-brand-primary text-text-on-brand font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            )}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Iniciar sesión</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => handleModeChange('register')}
            className={clsx(
              'touch-target inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer',
              mode === 'register'
                ? 'bg-brand-primary text-text-on-brand font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            )}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Crear cuenta</span>
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-sm text-status-danger"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' && (
            <Input
              label="Nombre completo"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Ej. Carlos Mendoza"
              value={form.fullName}
              onChange={handleChange}
              error={fieldErrors.fullName}
              required
            />
          )}

          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="correo@ejemplo.com"
            value={form.email}
            onChange={handleChange}
            error={fieldErrors.email}
            required
          />

          {mode === 'register' && (
            <Input
              label="Teléfono (opcional)"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+57 300 000 0000"
              value={form.phone}
              onChange={handleChange}
              error={fieldErrors.phone}
            />
          )}

          <Input
            label="Contraseña"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder="Mínimo 8 caracteres"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="touch-target inline-flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            }
          />

          <Button type="submit" isLoading={submitting} className="w-full">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{mode === 'login' ? 'Entrar a Dragon Barber' : 'Registrarme'}</span>
          </Button>
        </form>
      </Card>
    </main>
  )
}
