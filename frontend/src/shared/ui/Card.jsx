import clsx from 'clsx'

export function Card({ children, accent = false, className, ...props }) {
  return (
    <div
      className={clsx(
        'rounded-2xl bg-bg-surface border p-6 shadow-xl',
        accent ? 'border-border-brand' : 'border-border-subtle',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
