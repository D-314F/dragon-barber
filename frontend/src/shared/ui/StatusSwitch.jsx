import clsx from 'clsx'

export function StatusSwitch({
  checked,
  onChange,
  label,
  activeText = 'Activo',
  inactiveText = 'Inactivo',
  disabled = false,
  className,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={clsx(
        'touch-target inline-flex items-center gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-3.5 transition-colors hover:bg-bg-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      <span
        className={clsx(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          checked
            ? 'border-status-success/40 bg-status-success/25'
            : 'border-border-subtle bg-bg-app'
        )}
      >
        <span
          className={clsx(
            'inline-block h-4 w-4 rounded-full transition-transform duration-150',
            checked
              ? 'translate-x-5.5 bg-status-success'
              : 'translate-x-1 bg-text-muted'
          )}
        />
      </span>
      <span
        className={clsx(
          'text-xs font-semibold tracking-wide',
          checked ? 'text-status-success' : 'text-text-muted'
        )}
      >
        {checked ? activeText : inactiveText}
      </span>
    </button>
  )
}
