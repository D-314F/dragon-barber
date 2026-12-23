import { useId } from 'react'
import clsx from 'clsx'

export function Input({
  label,
  id,
  error,
  rightElement,
  className,
  containerClassName,
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = `${inputId}-error`

  return (
    <div className={clsx('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={clsx(
            'touch-target w-full rounded-xl bg-bg-elevated px-4 text-sm text-text-primary placeholder:text-text-muted border transition-colors',
            error
              ? 'border-status-danger'
              : 'border-border-subtle focus:border-brand-primary',
            rightElement ? 'pr-14' : '',
            className
          )}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-1 flex items-center justify-center">
            {rightElement}
          </div>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs text-status-danger">
          {error}
        </p>
      )}
    </div>
  )
}
