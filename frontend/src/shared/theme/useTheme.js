import { useContext } from 'react'
import { ThemeContext } from './themeContext.js'

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme debe utilizarse dentro de ThemeProvider')
  }
  return ctx
}
