import { CircleCheck, Share2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import { Button, ButtonLink, Card, StatusHero } from '../../components/ui'
import { localeFor, rupees } from '../../lib/format'
import { useAccount } from '../account/useAccount'
import { readPayment } from './draft'

/** The receipt. Shows exactly what a bank receipt shows, plus the safety check that was made. */
export function PaySuccessPage() {
  const { t, i18n } = useTranslation()
  const [draft] = useState(readPayment)
  const account = useAccount()
  if (!draft?.reference || !draft.at) return <Navigate to="/" replace />
  const when = new Date(draft.at).toLocaleString(localeFor(i18n.resolvedLanguage ?? 'en'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
  const rows = [
    ['to', draft.upi],
    ['from', `${account.bank.label} ••${account.last4}`],
    ['when', when],
    ['reference', draft.reference],
    ...(draft.note ? [['note', draft.note]] : []),
  ]
  const share = async () => {
    const text = t('done.shareText', { amount: rupees(draft.amount), name: draft.name, ref: draft.reference })
    if (navigator.share) await navigator.share({ title: t('done.title'), text }).catch(() => {})
    else await navigator.clipboard?.writeText(text).catch(() => {})
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <StatusHero tone="safe" className="flex flex-col items-center gap-2 py-9 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/10">
          <CircleCheck size={36} aria-hidden />
        </span>
        <h1 className="m-0 text-xl font-extrabold">{t('done.title')}</h1>
        <span className="font-money text-[48px] leading-none font-semibold">{rupees(draft.amount)}</span>
        <span className="text-sm opacity-95">{t('done.sentTo', { name: draft.name })}</span>
      </StatusHero>
      <Card className="flex flex-col">
        <dl className="m-0 flex flex-col">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-sm last:border-0">
              <dt className="text-ink-muted">{t(`done.row.${k}`)}</dt>
              <dd className="m-0 text-right font-semibold break-all">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex items-center gap-2 rounded-xl bg-safe-100 px-3 py-2.5 text-[13px] font-bold text-safe-700">
          <ShieldCheck size={16} aria-hidden />
          {t('done.checked', { score: draft.result?.score ?? 0 })}
        </p>
        {draft.trusted ? <p className="m-0 mt-2 text-[13px] text-ink-muted">{t('done.trusted', { name: draft.name })}</p> : null}
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" icon={<Share2 size={18} aria-hidden />} onClick={() => void share()}>
          {t('done.share')}
        </Button>
        <ButtonLink to="/" size="lg">
          {t('done.done')}
        </ButtonLink>
      </div>
    </div>
  )
}
