import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { levelFromScore, type ShieldLevel } from '../../features/shield/score'
import { cn } from '../../lib/cn'

const text: Record<ShieldLevel, string> = {
  green: 'text-safe-600',
  amber: 'text-caution-600',
  red: 'text-danger-600',
}

interface ShieldScoreGaugeProps {
  /** 0 = clearly safe, 100 = almost certainly a scam. */
  score: number
  size?: number
  /** Light text for use on the dark hero background. */
  onDark?: boolean
  className?: string
}

/**
 * Half-circle gauge for the Shield Score. Colour and label come from the same
 * thresholds the payment flow uses, so the gauge can never disagree with the decision.
 */
export function ShieldScoreGauge({ score, size = 200, onDark = false, className }: ShieldScoreGaugeProps) {
  const { t } = useTranslation()
  const uid = useId()
  const value = Math.round(Math.min(100, Math.max(0, score)))
  const level = levelFromScore(value)
  const r = 80
  const arc = Math.PI * r
  const label = t(`shield.level.${level}`)

  return (
    <figure
      className={cn('m-0 inline-flex flex-col items-center', className)}
      role="img"
      aria-label={t('shield.gaugeLabel', { score: value, level: label })}
    >
      <svg width={size} height={size * 0.6} viewBox="0 0 200 120" aria-hidden>
        <defs>
          <linearGradient id={`${uid}-green`} x1="0" x2="1">
            <stop offset="0" stopColor="#16B65C" />
            <stop offset="1" stopColor="#0B7A3B" />
          </linearGradient>
          <linearGradient id={`${uid}-amber`} x1="0" x2="1">
            <stop offset="0" stopColor="#FFA23A" />
            <stop offset="1" stopColor="#F2600C" />
          </linearGradient>
          <linearGradient id={`${uid}-red`} x1="0" x2="1">
            <stop offset="0" stopColor="#EF4444" />
            <stop offset="1" stopColor="#B91C1C" />
          </linearGradient>
        </defs>
        <path
          d="M20 100 A80 80 0 0 1 180 100"
          fill="none"
          stroke={onDark ? 'rgb(255 255 255 / 0.14)' : '#EEF1F6'}
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M20 100 A80 80 0 0 1 180 100"
          fill="none"
          stroke={`url(#${uid}-${level})`}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${(arc * value) / 100} ${arc}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <figcaption className="-mt-14 flex flex-col items-center">
        <span className={cn('font-display text-4xl font-extrabold', onDark ? 'text-white' : 'text-ink')}>{value}</span>
        <span className={cn('text-sm font-bold', onDark ? 'text-white/80' : text[level])}>{label}</span>
      </figcaption>
    </figure>
  )
}
