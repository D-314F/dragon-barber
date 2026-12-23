import clsx from 'clsx'

const VARIANT_CLASSES = {
  ghost:
    'bg-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary',
  secondary:
    'bg-bg-elevated text-text-primary border border-border-subtle hover:bg-bg-hover',
  primary:
    'bg-brand-primary text-text-on-brand hover:bg-brand-primary-hover active:bg-brand-primary-active',
  danger:
    'bg-status-danger/12 text-status-danger border border-status-danger/35 hover:bg-status-danger/22',
}

export function IconButton({
  label,
  variant = 'ghost',
  type = 'button',
  isLoading = false,
  disabled = false,
  children,
  className,
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled || isLoading}
      className={clsx(
        'touch-target inline-flex shrink-0 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.ghost,
        className
      )}
      {...props}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        children
      )}
    </button>
  )
}
