import { CircleCheck, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button, ButtonLink, Card, StatusHero, Toggle } from '../../components/ui'
import { rupees, timeOf } from '../../lib/format'
import { WhyScore } from '../shield/WhyScore'
import { readPayment, savePayment } from './draft'

/** Amber: a short, plain warning, then the person decides. Nothing is blocked. */
export function AmberWarningPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [draft] = useState(readPayment)
  const [trust, setTrust] = useState(false)
  if (!draft?.result || !draft.at) return <Navigate to="/pay" replace />
  const { result } = draft

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <StatusHero tone="caution" className="flex items-center gap-5">
        <span className="font-display flex size-20 shrink-0 items-center justify-center rounded-full border-[6px] border-white/80 text-3xl font-extrabold">
          {result.score}
        </span>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-extrabold tracking-[0.8px] opacity-90">{t('amber.tag')}</span>
          <h1 className="m-0 text-2xl leading-7 font-extrabold">{t('amber.title', { name: draft.name })}</h1>
          <span className="text-sm opacity-90">
            {rupees(draft.amount)} · {timeOf(draft.at, i18n.resolvedLanguage ?? 'en')}
          </span>
        </div>
      </StatusHero>
      <Card className="flex flex-col gap-3.5">
        <h2 className="m-0 text-base font-extrabold">{t('amber.why')}</h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {result.reasons.map((r, i) => (
            <li key={r.key} className="flex items-start gap-3 text-[15px]">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-caution-100 text-sm font-extrabold text-caution-700">{i + 1}</span>
              <span className="pt-0.5">{t(`shieldReason.${r.key}`)}</span>
            </li>
          ))}
          {result.good.includes('noReports') ? (
            <li className="flex items-start gap-3 text-[15px]">
              <CircleCheck size={28} aria-hidden className="shrink-0 text-safe-600" />
              <span className="pt-0.5">{t('amber.noReports')}</span>
            </li>
          ) : null}
        </ol>
        <div className="rounded-2xl bg-surface-soft px-4">
          <Toggle label={t('amber.saveTrusted', { name: draft.name })} checked={trust} onChange={setTrust} />
        </div>
      </Card>
      <WhyScore result={result} />
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          block
          onClick={() => {
            savePayment({ ...draft, trusted: trust })
            void navigate('/pay/pin')
          }}
        >
          {t('amber.continue')}
        </Button>
        <ButtonLink to="/" size="lg" variant="secondary" block>
          {t('amber.cancel')}
        </ButtonLink>
        <Link to="/ask" className="flex items-center justify-center gap-2 py-2 text-sm font-bold text-blue-600 no-underline">
          <MessageCircle size={18} aria-hidden />
          {t('amber.ask')}
        </Link>
      </div>
    </div>
  )
}
