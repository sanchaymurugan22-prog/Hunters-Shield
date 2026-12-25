import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export type StatusTone = 'safe' | 'caution' | 'danger' | 'brand' | 'night'

const tones: Record<StatusTone, string> = {
  safe: 'bg-safe',
  caution: 'bg-caution',
  danger: 'bg-danger',
  brand: 'bg-brand',
  night: 'bg-hero',
}

/** A coloured, engraved status card (green safe, amber check, red scam), the big moment on a screen. */
export function StatusHero({ tone, className, children, ...rest }: HTMLAttributes<HTMLElement> & { tone: StatusTone }) {
  return (
    <section
      className={cn(
        'relative isolate overflow-hidden rounded-[28px] p-6 text-white shadow-[var(--shadow-hero)] ring-1 ring-white/15 ring-inset',
        tones[tone],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="bg-waves-light absolute inset-0 -z-10 opacity-80" />
      <span aria-hidden className="rosette absolute -top-20 -right-20 -z-10 size-[320px] animate-[spin_180s_linear_infinite] opacity-[0.22]" />
      <span aria-hidden className="sheen -z-10" />
      <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.12)_0%,rgb(255_255_255/0)_100%)]" />
      {children}
    </section>
  )
}
