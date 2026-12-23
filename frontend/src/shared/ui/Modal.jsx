import { useEffect, useId, useRef } from 'react'
import clsx from 'clsx'
import { X } from 'lucide-react'
import { IconButton } from './IconButton.jsx'

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
}) {
  const titleId = useId()
  const descId = useId()
  const previousFocusRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined

    previousFocusRef.current = document.activeElement
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = originalOverflow
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const maxWidthClass =
    size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-bg-app/75 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={clsx(
          'relative z-10 w-full rounded-2xl border border-border-brand bg-bg-surface p-6 shadow-elevated max-h-[90vh] overflow-y-auto',
          maxWidthClass
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="space-y-1">
            <h2
              id={titleId}
              className="font-display text-lg font-bold tracking-wide text-text-primary"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm text-text-muted">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Cerrar ventana" onClick={onClose}>
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="pt-5">{children}</div>
      </div>
    </div>
  )
}
