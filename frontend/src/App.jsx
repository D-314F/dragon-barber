import { AppRouter } from '@/app/AppRouter.jsx'
import { AuthProvider } from '@/features/auth/context/AuthProvider.jsx'
import { ThemeProvider } from '@/shared/theme/ThemeProvider.jsx'
import { TimeFormatProvider } from '@/shared/time/TimeFormatProvider.jsx'

function App() {
  return (
    <ThemeProvider>
      <TimeFormatProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </TimeFormatProvider>
    </ThemeProvider>
  )
}

export default App
