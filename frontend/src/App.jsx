import { AppRouter } from '@/app/AppRouter.jsx'
import { AuthProvider } from '@/features/auth/context/AuthProvider.jsx'

function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  )
}

export default App
