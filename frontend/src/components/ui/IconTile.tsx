import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type IconTileTone = 'blue' | 'purple' | 'saffron' | 'safe' | 'caution' | 'danger' | 'glass'

const tones: Record<IconTileTone, string> = {
  blue: 'bg-blue-100 text-blue-600',
  purple: 'bg-[#f1eafd] text-purple-600',
  saffron: 'bg-[#fff1e3] text-saffron-500',
  safe: 'bg-safe-100 text-safe-600',
  caution: 'bg-caution-100 text-caution-600',
  danger: 'bg-danger-100 text-danger-600',
  glass: 'bg-white/12 text-white border border-white/15',
}

interface IconTileProps {
  tone?: IconTileTone
  size?: 'sm' | 'md' | 'lg'
  className?: string
  children: ReactNode
}

const sizes = { sm: 'size-9 rounded-xl', md: 'size-12 rounded-[14px]', lg: 'size-14 rounded-[var(--radius-tile)]' }

/** A rounded square holding an icon, as used in menus and quick actions. */
export function IconTile({ tone = 'blue', size = 'md', className, children }: IconTileProps) {
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center', tones[tone], sizes[size], className)}>
      {children}
    </span>
  )
}
