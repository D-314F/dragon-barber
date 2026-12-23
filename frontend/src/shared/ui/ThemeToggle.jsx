import clsx from 'clsx'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/shared/theme/useTheme.js'
import { IconButton } from './IconButton.jsx'

export function ThemeToggle({ compact = false, className }) {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'

  if (compact) {
    return (
      <IconButton
        label={label}
        variant="secondary"
        onClick={toggleTheme}
        className={className}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-brand-primary" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-brand-primary" aria-hidden="true" />
        )}
      </IconButton>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className={clsx(
        'touch-target inline-flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary cursor-pointer',
        className
      )}
    >
      <span className="inline-flex items-center gap-2.5">
        {isDark ? (
          <Sun className="h-4 w-4 text-brand-primary" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-brand-primary" aria-hidden="true" />
        )}
        <span>{isDark ? 'Modo oscuro' : 'Modo claro'}</span>
      </span>
      <span className="text-xs text-text-muted">{isDark ? 'Claro →' : 'Oscuro →'}</span>
    </button>
  )
}
