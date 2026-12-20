import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'article'
  padding?: 'none' | 'md' | 'lg'
}

const pad = { none: '', md: 'p-5', lg: 'p-6 sm:p-7' }

/** Frosted white card on the light mesh background. */
export function Card({ as: Tag = 'section', padding = 'md', className, ...rest }: CardProps) {
  return <Tag className={cn('card', pad[padding], className)} {...rest} />
}

/**
 * The dark "security card": deep indigo with gold and emerald light, an engraved rosette,
 * fine wave lines and a holographic strip, like a metal bank card or a banknote.
 * Used for the balance on Home and the big moments in the payment flow.
 */
export function HeroCard({ as: Tag = 'section', padding = 'lg', className, children, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        'bg-hero relative isolate overflow-hidden rounded-[28px] text-white shadow-[var(--shadow-hero)] ring-1 ring-white/10 ring-inset',
        pad[padding],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="bg-waves-light absolute inset-0 -z-10 opacity-70" />
      <span aria-hidden className="rosette absolute -top-24 -right-24 -z-10 size-[340px] opacity-[0.16]" />
      <span aria-hidden className="bg-foil absolute top-0 right-2.5 -z-10 h-full w-2 opacity-45 mix-blend-screen" />
      <span aria-hidden className="bg-tricolour absolute inset-x-0 top-0 -z-10 h-[3px]" />
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.08)_0%,rgb(255_255_255/0)_100%)]"
      />
      {children}
    </Tag>
  )
}
