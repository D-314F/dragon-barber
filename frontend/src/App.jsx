import { AppRouter } from '@/app/AppRouter.jsx'
import { AuthProvider } from '@/features/auth/context/AuthProvider.jsx'
import { ThemeProvider } from '@/shared/theme/ThemeProvider.jsx'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
