import { useId } from 'react'
import clsx from 'clsx'

export function Select({
  label,
  id,
  error,
  children,
  className,
  containerClassName,
  ...props
}) {
  const generatedId = useId()
  const selectId = id || generatedId
  const errorId = `${selectId}-error`

  return (
    <div className={clsx('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}

      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={clsx(
          'touch-target w-full rounded-xl bg-bg-elevated px-4 text-sm text-text-primary border transition-colors cursor-pointer',
          error
            ? 'border-status-danger'
            : 'border-border-subtle focus:border-brand-primary',
          className
        )}
        {...props}
      >
        {children}
      </select>

      {error && (
        <p id={errorId} role="alert" className="text-xs text-status-danger">
          {error}
        </p>
      )}
    </div>
  )
}
