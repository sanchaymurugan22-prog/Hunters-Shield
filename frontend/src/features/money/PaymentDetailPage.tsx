import { ArrowRight, BadgeCheck, Download, FileText, Link2, ShieldX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { ButtonLink, Card, PageHeader, ShieldScoreGauge } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees, shortDateTime, signedRupees } from '../../lib/format'
import { findPayment, type Payment } from '../../lib/sample'
import { useAccount } from '../account/useAccount'
import { levelFromScore } from '../shield/score'

const headerTone = {
  safe: 'bg-safe',
  warned: 'bg-caution',
  stopped: 'bg-danger',
  received: 'bg-brand',
} as const

function Summary({ payment }: { payment: Payment }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const incoming = payment.status === 'received'
  return (
    <section
      className={cn(
        'relative isolate overflow-hidden rounded-[28px] p-6 text-white shadow-[var(--shadow-hero)] ring-1 ring-white/15 ring-inset',
        headerTone[payment.status],
      )}
    >
      <span aria-hidden className="bg-waves-light absolute inset-0 -z-10 opacity-80" />
      <span aria-hidden className="rosette absolute -top-20 -right-20 -z-10 size-[300px] opacity-[0.2]" />
      <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.12)_0%,rgb(255_255_255/0)_100%)]" />
      <span className="text-xs font-extrabold tracking-[0.8px] uppercase opacity-90">
        {t(`payment.status.${payment.status}`)}
        {payment.score !== undefined ? ` · ${t('payment.score', { score: payment.score })}` : ''}
      </span>
      <div className="mt-2 flex items-center gap-3">
        {payment.status === 'stopped' ? <ShieldX size={34} aria-hidden /> : null}
        <span className="font-money text-[44px] leading-none font-semibold tracking-tight">
          {payment.status === 'stopped' ? <s>{rupees(payment.amount)}</s> : signedRupees(payment.amount, incoming ? 'in' : 'out')}
        </span>
      </div>
      <p className="m-0 mt-1 text-sm opacity-90">
        {t(incoming ? 'payment.fromLine' : 'payment.toLine', { who: payment.upi, when: shortDateTime(payment.at, lang) })}
        {payment.label ? ` · “${payment.label}”` : ''}
        {payment.status === 'stopped' ? ` · ${t('payment.notSentShort')}` : ''}
      </p>
    </section>
  )
}

function Reasons({ payment }: { payment: Payment }) {
  const { t } = useTranslation()
  if (!payment.reasons?.length) return null
  const max = Math.max(...payment.reasons.map((r) => r.points), 1)
  const flagged = payment.status === 'stopped' || payment.status === 'warned'
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="m-0 text-base font-extrabold">{t(flagged ? `payment.why.${payment.status}` : 'payment.why.safe')}</h2>
        {flagged ? <p className="m-0 mt-0.5 text-[13px] text-ink-muted">{t('payment.whyBody')}</p> : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {payment.reasons.map((r) => (
          <li key={r.key} className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-3 text-sm">
              <span>{t(`payment.reason.${r.key}`)}</span>
              {flagged ? <span className={cn('font-extrabold', payment.status === 'stopped' ? 'text-danger-600' : 'text-caution-600')}>+{r.points}</span> : <BadgeCheck size={18} aria-hidden className="shrink-0 text-safe-600" />}
            </span>
            {flagged ? (
              <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-soft">
                <span className={cn('grow-x block h-full rounded-full', payment.status === 'stopped' ? 'bg-danger' : 'bg-caution')} style={{ width: `${(r.points / max) * 100}%` }} />
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Timeline({ payment }: { payment: Payment }) {
  const { t } = useTranslation()
  if (!payment.timeline?.length) return null
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="m-0 text-base font-extrabold">{t('payment.steps')}</h2>
      <ol className="m-0 flex list-none flex-col p-0">
        {payment.timeline.map((e, i) => (
          <li key={e.time + e.key} className="relative flex gap-4 pb-4 last:pb-0">
            {i < payment.timeline!.length - 1 ? <span aria-hidden className="absolute top-5 left-[29px] h-full w-0.5 bg-line" /> : null}
            <span className="w-11 shrink-0 pt-0.5 text-[13px] font-bold text-ink-muted">{e.time}</span>
            <span aria-hidden className={cn('relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full', i === 2 ? 'bg-danger' : 'bg-blue-600')} />
            <span className="text-sm">{t(`payment.event.${e.key}`)}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function Proof({ payment }: { payment: Payment }) {
  const { t } = useTranslation()
  if (!payment.proof) return null
  const short = `${payment.proof.hash.slice(0, 6)}…${payment.proof.hash.slice(-4)}`
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
        <Link2 size={20} aria-hidden className="text-purple-600" />
        {t('payment.proofTitle')}
      </h2>
      <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('payment.proofBody')}</p>
      <p className="m-0 rounded-xl bg-surface-soft px-3 py-2 font-mono text-[13px]">
        {short} · {t('payment.block', { block: payment.proof.block.toLocaleString('en-IN') })}
      </p>
      <span className="flex items-center gap-2 text-sm font-bold text-safe-700">
        <BadgeCheck size={18} aria-hidden />
        {t('payment.verified')}
      </span>
    </Card>
  )
}

export function PaymentDetailPage() {
  const { t } = useTranslation()
  const { paymentId = '' } = useParams()
  const mine = useAccount().payments
  const payment = mine.find((p) => p.id === paymentId) ?? findPayment(paymentId)

  if (!payment) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={t('payment.title')} backTo="/history" crumbs={[{ label: t('nav.history'), to: '/history' }]} />
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <p className="m-0 text-ink-muted">{t('payment.notFound')}</p>
          <ButtonLink to="/history" variant="secondary">
            {t('payment.backToHistory')}
          </ButtonLink>
        </Card>
      </div>
    )
  }

  const level = payment.score !== undefined ? levelFromScore(payment.score) : null
  const links = [
    payment.proof && { key: 'evidence', to: '/evidence', icon: FileText },
    payment.status === 'stopped' && { key: 'scamList', to: '/report-scam', icon: ArrowRight },
    { key: 'pdf', to: '', icon: Download },
  ].filter(Boolean) as { key: string; to: string; icon: typeof FileText }[]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('payment.title')} backTo="/history" crumbs={[{ label: t('nav.history'), to: '/history' }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <div className="flex flex-col gap-6">
          <Summary payment={payment} />
          <Reasons payment={payment} />
          <Timeline payment={payment} />
        </div>
        <aside className="flex flex-col gap-6">
          {payment.score !== undefined && level ? (
            <Card className="flex flex-col items-center gap-2">
              <h2 className="m-0 self-start text-base font-extrabold">{t('payment.shieldScore')}</h2>
              <ShieldScoreGauge score={payment.score} size={220} />
            </Card>
          ) : null}
          {payment.status === 'stopped' ? (
            <Card className="flex flex-col gap-3">
              <h2 className="m-0 text-base font-extrabold">{t('payment.complaint')}</h2>
              <p className="m-0 text-sm text-ink-muted">{t('payment.complaintReady')}</p>
              <ButtonLink to={`/recovery/complaint?payment=${payment.id}`} block>
                {t('payment.reviewComplaint')}
              </ButtonLink>
            </Card>
          ) : null}
          {payment.status !== 'stopped' ? (
            <Card className="flex flex-col gap-3">
              <h2 className="m-0 text-base font-extrabold">{t('payment.wasScam')}</h2>
              <p className="m-0 text-sm text-ink-muted">{t('payment.wasScamBody')}</p>
              <ButtonLink to={`/recovery/complaint?payment=${payment.id}`} variant="secondary" block>
                {t('payment.wasScamGo')}
              </ButtonLink>
            </Card>
          ) : null}
          <Proof payment={payment} />
          <Card padding="none" className="overflow-hidden">
            {links.map(({ key, to, icon: Icon }) =>
              to ? (
                <Link key={key} to={to} className="flex items-center gap-3 border-b border-line px-5 py-4 text-sm font-semibold text-ink no-underline last:border-0 hover:bg-surface-soft">
                  <Icon size={18} aria-hidden className="text-blue-600" />
                  <span className="flex-1">{t(`payment.link.${key}`)}</span>
                  <ArrowRight size={16} aria-hidden className="text-ink-muted" />
                </Link>
              ) : (
                <button
                  key={key}
                  type="button"
                  onClick={() => window.print()}
                  className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-5 py-4 text-left text-sm font-semibold text-ink hover:bg-surface-soft"
                >
                  <Icon size={18} aria-hidden className="text-blue-600" />
                  <span className="flex-1">{t(`payment.link.${key}`)}</span>
                </button>
              ),
            )}
          </Card>
        </aside>
      </div>
    </div>
  )
}
