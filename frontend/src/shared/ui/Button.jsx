import clsx from 'clsx'

const VARIANT_CLASSES = {
  primary:
    'bg-brand-primary text-text-on-brand hover:bg-brand-primary-hover active:bg-brand-primary-active font-semibold shadow-sm',
  secondary:
    'bg-bg-elevated text-text-primary border border-border-subtle hover:bg-bg-hover font-medium',
  ghost:
    'bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary font-medium',
  danger:
    'bg-status-danger/15 text-status-danger border border-status-danger/40 hover:bg-status-danger/25 font-medium',
}

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  isLoading = false,
  disabled = false,
  className,
  ...props
}) {
  const isDisabled = disabled || isLoading

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={clsx(
        'touch-target inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        className
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
          <span>Procesando...</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
