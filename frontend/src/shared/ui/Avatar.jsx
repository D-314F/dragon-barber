import clsx from 'clsx'

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'DB'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Avatar({ name, size = 'md', active = false, className }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-display font-bold tracking-wide select-none',
        active
          ? 'bg-brand-primary text-text-on-brand border-brand-primary'
          : 'bg-brand-subtle text-brand-primary border-border-brand',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    >
      {getInitials(name)}
    </span>
  )
}
