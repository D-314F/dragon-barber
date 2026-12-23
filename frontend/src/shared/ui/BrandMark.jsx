import clsx from 'clsx'
import dragonMark from '@/assets/dragon-barber-mark.jpg'

export function BrandMark({ variant = 'compact', className }) {
  return (
    <div className={clsx('inline-flex items-center gap-3', className)}>
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-brand bg-bg-app p-0.5 ring-2 ring-brand-subtle shadow-lg">
        <img
          src={dragonMark}
          alt="Emblema Dragon Barber"
          className="h-full w-full rounded-full object-cover"
        />
      </div>

      {variant === 'compact' && (
        <div className="min-w-0 leading-none">
          <p className="font-display text-sm font-bold tracking-[0.12em] text-text-primary truncate">
            DRAGON BARBER
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-brand-primary">
            Studio
          </p>
        </div>
      )}
    </div>
  )
}
