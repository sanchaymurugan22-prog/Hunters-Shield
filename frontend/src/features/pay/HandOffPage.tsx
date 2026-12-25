import { ArrowRight, CircleCheck, Info, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { Avatar, Button, ButtonLink, Card } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { PAY_APPS, rememberSent } from '../account/apps'
import { useAccount } from '../account/useAccount'
import { useCallAtPin } from './call'
import { makeReference, readPayment, savePayment } from './draft'

/** Paying with a connected app: our check is done, and this is where that app would open for its own PIN. */
export function HandOffPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [draft] = useState(readPayment)
  const { uid, ready } = useAccount()
  useCallAtPin(draft)
  if (!ready) return null
  if (!draft?.cleared || !draft.app || draft.reference || !uid) return <Navigate to="/pay" replace />
  const app = PAY_APPS.find((a) => a.id === draft.app?.id) ?? PAY_APPS[5]

  const finish = () => {
    const at = new Date().toISOString()
    rememberSent(uid, { upi: draft.upi, amount: draft.amount, at, status: 'safe' })
    savePayment({ ...draft, at, reference: makeReference() })
    void navigate('/pay/done', { replace: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <span className="inline-flex items-center gap-2 self-center rounded-full bg-safe-100 px-3.5 py-1.5 text-[13px] font-bold text-safe-700">
        <ShieldCheck size={16} aria-hidden />
        {t('handOff.checked')}
      </span>
      <div className="flex items-center justify-center gap-5" aria-hidden>
        <Avatar name={draft.name} size="lg" />
        <ArrowRight size={24} className="text-ink-muted" />
        <span className={cn('flex size-16 items-center justify-center rounded-[20px] bg-gradient-to-br text-xl font-extrabold text-white', app.tone)}>{app.short}</span>
      </div>
      <div className="flex flex-col gap-2 text-center">
        <h1 className="m-0 text-2xl leading-8 font-extrabold">{t('handOff.title', { app: draft.app.name })}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('handOff.body', { app: draft.app.name })}</p>
      </div>
      <Card className="flex flex-col gap-1 text-center">
        <span className="font-money text-[40px] leading-none font-semibold">{rupees(draft.amount)}</span>
        <span className="font-bold">{draft.name}</span>
        <span className="text-[13px] text-ink-muted">{draft.app.upi}</span>
      </Card>
      <p className="m-0 flex gap-2.5 rounded-2xl bg-surface-soft p-3.5 text-[13px] leading-[19px]">
        <Info size={18} aria-hidden className="shrink-0 text-blue-600" />
        {t('handOff.practice', { app: draft.app.name })}
      </p>
      <Button size="lg" block icon={<CircleCheck size={18} aria-hidden />} onClick={finish}>
        {t('handOff.finish')}
      </Button>
      <ButtonLink to="/" size="lg" variant="secondary" block>
        {t('guardian.cancel')}
      </ButtonLink>
    </div>
  )
}
