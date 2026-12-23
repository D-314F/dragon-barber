import { useId } from 'react'
import clsx from 'clsx'
import { Search, X } from 'lucide-react'
import { IconButton } from './IconButton.jsx'

export function SearchField({
  label,
  value,
  onChange,
  onClear,
  placeholder = 'Buscar...',
  className,
  ...props
}) {
  const inputId = useId()

  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-4 h-4 w-4 text-text-muted"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="touch-target w-full rounded-xl border border-border-subtle bg-bg-elevated pl-11 pr-12 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-brand-primary"
          {...props}
        />
        {value && onClear && (
          <div className="absolute right-0.5 flex items-center">
            <IconButton
              label="Limpiar búsqueda"
              variant="ghost"
              onClick={onClear}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        )}
      </div>
    </div>
  )
}
