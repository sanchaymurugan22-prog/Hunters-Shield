import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'safe' | 'caution' | 'danger' | 'info' | 'neutral'

const tones: Record<BadgeTone, string> = {
  safe: 'bg-safe-100 text-safe-700',
  caution: 'bg-caution-100 text-caution-700',
  danger: 'bg-danger-100 text-danger-700',
  info: 'bg-blue-100 text-blue-600',
  neutral: 'bg-surface-soft text-ink-muted',
}

interface BadgeProps {
  tone?: BadgeTone
  /** Show a small coloured dot before the text. */
  dot?: boolean
  className?: string
  children: ReactNode
}

export function Badge({ tone = 'neutral', dot = false, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden className="size-2 rounded-full bg-current" /> : null}
      {children}
    </span>
  )
}
