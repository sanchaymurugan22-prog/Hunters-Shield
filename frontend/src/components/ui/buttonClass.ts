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
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl font-bold no-underline transition ' +
  'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none'

const variants: Record<ButtonVariant, string> = {
  primary: 'btn-primary border-0 hover:brightness-110',
  secondary: 'border border-line bg-white text-ink hover:bg-surface-soft',
  ghost: 'border-0 bg-transparent text-blue-600 hover:bg-blue-100',
  safe: 'border-0 text-white bg-safe shadow-[var(--shadow-safe)] hover:brightness-110',
  danger: 'border-0 text-white bg-danger shadow-[var(--shadow-danger)] hover:brightness-110',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-14 px-6 text-base',
}

/** Shared class names, so links can look exactly like buttons. */
export function buttonClass({ variant = 'primary', size = 'md', block = false }: StyleProps = {}) {
  return cn(base, variants[variant], sizes[size], block && 'w-full')
}
