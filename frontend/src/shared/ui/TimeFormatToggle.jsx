import clsx from 'clsx'
import { Clock } from 'lucide-react'
import { useTimeFormat } from '@/shared/time/useTimeFormat.js'

export function TimeFormatToggle({ compact = false, className }) {
  const { timeFormat, toggleTimeFormat } = useTimeFormat()
  const nextFormat = timeFormat === '12h' ? '24h' : '12h'
  const ariaLabel = `Cambiar formato de hora a ${nextFormat}`

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTimeFormat}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={clsx(
          'touch-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-bg-hover hover:border-border-brand cursor-pointer',
          className
        )}
      >
        <Clock className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
        <span className="tabular-nums">{timeFormat}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTimeFormat}
      aria-label={ariaLabel}
      className={clsx(
        'touch-target inline-flex w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary cursor-pointer',
        className
      )}
    >
      <span className="inline-flex items-center gap-2.5">
        <Clock className="h-4 w-4 text-brand-primary" aria-hidden="true" />
        <span>Hora: {timeFormat}</span>
      </span>
      <span className="text-xs text-text-muted">{nextFormat} →</span>
    </button>
  )
}
