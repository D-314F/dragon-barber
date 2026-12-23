import clsx from 'clsx'

export function Card({
  children,
  accent = false,
  glass = false,
  className,
  ...props
}) {
  return (
    <div
      className={clsx(
        'rounded-2xl border p-6 transition-colors',
        glass
          ? 'bg-glass-surface backdrop-blur-md shadow-elevated'
          : 'bg-bg-surface shadow-elevated',
        accent ? 'border-border-brand' : 'border-border-subtle',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
