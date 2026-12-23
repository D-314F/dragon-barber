import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppointmentsPage } from '@/features/appointments/pages/AppointmentsPage.jsx'
import { AuthPage } from '@/features/auth/pages/AuthPage.jsx'
import { BarbersPage } from '@/features/barbers/pages/BarbersPage.jsx'
import { DashboardPage } from './DashboardPage.jsx'
import { ProtectedRoute } from './ProtectedRoute.jsx'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/appointments"
          element={
            <ProtectedRoute>
              <AppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/barbers"
          element={
            <ProtectedRoute allowedRoles={['admin', 'barber']}>
              <BarbersPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
