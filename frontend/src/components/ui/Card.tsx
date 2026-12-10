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
 * The dark navy-to-purple hero card with the tricolour line on top,
 * used for the balance on Home and the big moments in the payment flow.
 */
export function HeroCard({ as: Tag = 'section', padding = 'lg', className, children, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        'bg-hero relative isolate overflow-hidden rounded-[28px] text-white shadow-[var(--shadow-hero)]',
        pad[padding],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="bg-tricolour absolute inset-x-0 top-0 -z-10 h-[3px]" />
      <span
        aria-hidden
        className="absolute -right-16 -top-20 -z-10 size-60 rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.16)_0%,rgb(255_255_255/0)_70%)]"
      />
      <span aria-hidden className="absolute -bottom-20 -left-10 -z-10 size-52 rounded-full border border-white/10" />
      {children}
    </Tag>
  )
}
