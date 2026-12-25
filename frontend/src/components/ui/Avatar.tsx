import { cn } from '../../lib/cn'
import { initials } from '../../lib/initials'

const palettes = [
  'from-blue-600 to-purple-600',
  'from-saffron-500 to-[#e0337a]',
  'from-[#16b65c] to-[#0b7a3b]',
  'from-[#0ea5e9] to-blue-600',
  'from-purple-600 to-[#e0337a]',
]

/** Same name always gets the same colour. */
function paletteFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0
  return palettes[hash % palettes.length]
}

interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = { sm: 'size-9 text-[13px]', md: 'size-12 text-[15px]', lg: 'size-16 text-xl' }

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_6px_12px_-6px_rgb(20_26_90/0.5)]',
        paletteFor(name),
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
