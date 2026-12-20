import { ShieldX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Avatar, Badge, type BadgeTone } from '../../components/ui'
import { cn } from '../../lib/cn'
import { signedRupees, rupees, timeOf } from '../../lib/format'
import type { Payment, PaymentStatus } from '../../lib/sample'

const STATUS_TONE: Record<PaymentStatus, BadgeTone> = {
  safe: 'safe',
  warned: 'caution',
  stopped: 'danger',
  received: 'info',
}

/** Who the payment was with: a reported scammer shows a red warning tile instead of a face. */
export function PaymentAvatar({ payment, size = 'sm' }: { payment: Payment; size?: 'sm' | 'md' }) {
  if (payment.status === 'stopped') {
    return (
      <span
        aria-hidden
        className={cn('bg-danger inline-flex shrink-0 items-center justify-center rounded-full text-white', size === 'sm' ? 'size-10' : 'size-12')}
      >
        <ShieldX size={20} />
      </span>
    )
  }
  return <Avatar name={payment.name} size={size} className={size === 'sm' ? 'size-10' : undefined} />
}

/** The amount, coloured by what happened: money in is green, a stopped scam is struck through. */
export function PaymentAmount({ payment, className }: { payment: Payment; className?: string }) {
  const { t } = useTranslation()
  if (payment.status === 'stopped') {
    return (
      <span className={cn('font-extrabold whitespace-nowrap text-danger-600', className)}>
        <span className="sr-only">{t('payment.notSent')} </span>
        <s>{rupees(payment.amount)}</s>
      </span>
    )
  }
  const incoming = payment.status === 'received'
  return (
    <span className={cn('font-extrabold whitespace-nowrap', incoming ? 'text-safe-600' : 'text-ink', className)}>
      {signedRupees(payment.amount, incoming ? 'in' : 'out')}
    </span>
  )
}

/** One payment in a list (Home, History on phone). */
export function PaymentRow({ payment }: { payment: Payment }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const title = payment.status === 'stopped' ? t('payment.status.stopped') : payment.status === 'received' ? t('payment.from', { name: payment.name }) : payment.name
  const detail =
    payment.status === 'stopped'
      ? `${payment.name} · ${timeOf(payment.at, lang)}`
      : `${t(`payment.status.${payment.status}`)} · ${timeOf(payment.at, lang)}`

  return (
    <li>
      <Link
        to={`/history/${payment.id}`}
        className="flex items-center gap-3 rounded-2xl px-2 py-2.5 text-ink no-underline transition hover:bg-surface-soft"
      >
        <PaymentAvatar payment={payment} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-bold">{title}</span>
          <span className={cn('truncate text-[13px]', payment.status === 'stopped' ? 'text-danger-600' : 'text-ink-muted')}>
            {payment.status !== 'stopped' && payment.status !== 'received' ? (
              <span aria-hidden className={cn('mr-1.5 inline-block size-2 rounded-full', payment.status === 'safe' ? 'bg-safe' : 'bg-caution')} />
            ) : null}
            {detail}
          </span>
        </span>
        <PaymentAmount payment={payment} className="text-[15px]" />
      </Link>
    </li>
  )
}

export function StatusBadge({ payment }: { payment: Payment }) {
  const { t } = useTranslation()
  return (
    <Badge tone={STATUS_TONE[payment.status]} dot>
      {t(`payment.status.${payment.status}`)}
    </Badge>
  )
}
