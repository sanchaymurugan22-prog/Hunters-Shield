import { useId } from 'react'

interface ShieldLogoProps {
  size?: number
  className?: string
}

/** Brand mark: shield with a check, on the blue-to-purple brand gradient. */
export function ShieldLogo({ size = 40, className }: ShieldLogoProps) {
  // Each copy needs its own gradient id: a hidden copy (e.g. the laptop sidebar on a phone) would blank out the others.
  const gradientId = `hs-logo-${useId()}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Hunter's Shield">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M32 11 L48 17 V29 C48 39 41 47 32 51 C23 47 16 39 16 29 V17 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M24.5 31l5 5 10-11" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
