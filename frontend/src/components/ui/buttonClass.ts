import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'safe' | 'danger'
export type ButtonSize = 'md' | 'lg'

export interface StyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Stretch to the full width of the parent (common on phone screens). */
  block?: boolean
  icon?: ReactNode
}

const base =
  '[&>svg]:shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl font-bold no-underline transition ' +
  'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none cursor-pointer select-none'

const variants: Record<ButtonVariant, string> = {
  primary: 'btn-primary border-0 hover:brightness-110',
  secondary: 'border border-line bg-white text-ink shadow-[0_6px_14px_-10px_rgb(20_26_90/0.4)] hover:border-[#c9d0ea] hover:bg-surface-soft',
  ghost: 'border-0 bg-transparent text-blue-600 hover:bg-blue-100',
  safe: 'border-0 text-white bg-safe shadow-[var(--shadow-safe)] hover:brightness-110',
  danger: 'border-0 text-white bg-danger shadow-[var(--shadow-danger)] hover:brightness-110',
}

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 text-[15px]',
  lg: 'min-h-14 px-6 text-base',
}

/** Shared class names, so links can look exactly like buttons. */
export function buttonClass({ variant = 'primary', size = 'md', block = false }: StyleProps = {}) {
  return cn(base, variants[variant], sizes[size], block ? 'w-full py-2 text-center leading-snug' : 'whitespace-nowrap')
}
