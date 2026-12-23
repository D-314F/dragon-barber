import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth.js'
import { Card } from '@/shared/ui/index.js'

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <main className="min-h-screen bg-bg-app text-text-primary flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <span
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-2 border-brand-primary border-t-transparent"
          />
          <p className="text-sm text-text-muted">Verificando sesión...</p>
        </div>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <main className="min-h-screen bg-bg-app text-text-primary flex items-center justify-center p-6">
        <Card accent className="max-w-md text-center space-y-2">
          <h1 className="text-xl font-bold text-status-danger">Acceso restringido</h1>
          <p className="text-sm text-text-muted">
            Tu rol ({user.role}) no tiene permisos para ver esta sección.
          </p>
        </Card>
      </main>
    )
  }

  return children
}
