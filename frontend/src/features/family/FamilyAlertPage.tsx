import { CircleCheck, Phone, ShieldCheck, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ButtonLink, Card, StatusHero } from '../../components/ui'
import { rupees } from '../../lib/format'
import { useAccount } from '../account/useAccount'
import { CASE, GUARDIAN, HELD_PAYMENT, PROTECTED } from './data'

/**
 * What a family member (here Arjun) sees when a scam is stopped on a parent's phone.
 * Calm first: the money is safe. Then how to help, then any payment waiting for an OK.
 */
export function FamilyAlertPage() {
  const { t } = useTranslation()
  const mother = useAccount().name.split(' ')[0]
  const [answer, setAnswer] = useState<'approved' | 'stopped' | null>(null)
  const [left, setLeft] = useState((HELD_PAYMENT.holdMinutes - HELD_PAYMENT.heldMinutesAgo) * 60)

  useEffect(() => {
    if (answer) return
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [answer])

  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-center text-[13px] font-semibold text-ink-muted">{t('alert.signedInAs', { name: GUARDIAN.short })}</p>
      <StatusHero tone="night" className="flex flex-col gap-3">
        <span className="text-xs font-extrabold tracking-[0.8px] text-[#ffd29a]">{t('alert.label', { time: '11:43 am' })}</span>
        <h1 className="m-0 text-[26px] leading-tight font-extrabold">{t('alert.title', { name: mother })}</h1>
        <p className="m-0 text-[15px] text-[#c7d2fe]">{t('alert.body', { amount: rupees(CASE.amount) })}</p>
        <span className="flex items-center gap-2 self-start rounded-full bg-[rgb(27_191_103/0.25)] px-3.5 py-2 text-sm font-extrabold">
          <ShieldCheck size={18} aria-hidden />
          {t('alert.safe')}
        </span>
        <div className="mt-1 grid gap-3 sm:grid-cols-2">
          <ButtonLink to="tel:+919800000000" variant="safe" size="lg" icon={<Phone size={20} aria-hidden />}>
            {t('alert.call', { name: PROTECTED.short })}
          </ButtonLink>
          <ButtonLink to="/pay/stopped" variant="secondary" size="lg">
            {t('alert.seeWhat')}
          </ButtonLink>
        </div>
      </StatusHero>
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-base font-extrabold">{t('alert.howTitle')}</h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {(['noBlame', 'noMoney', 'complaint'] as const).map((k, i) => (
            <li key={k} className="flex items-start gap-3 text-[15px]">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-extrabold text-blue-600">{i + 1}</span>
              <span className="pt-0.5">{t(`alert.how.${k}`)}</span>
            </li>
          ))}
        </ol>
        <ButtonLink to="/recovery/complaint" variant="secondary" className="self-start">
          {t('alert.helpSend')}
        </ButtonLink>
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-base font-extrabold">{t('alert.waitingTitle')}</h2>
        <div className="flex flex-col">
          <span className="font-money text-2xl font-semibold">
            {rupees(HELD_PAYMENT.amount)} <span className="font-sans text-base font-bold">{t('alert.to', { name: HELD_PAYMENT.to })}</span>
          </span>
          <span className="text-sm text-ink-muted">
            {t('alert.waitingDetail', { name: `${PROTECTED.short} (${PROTECTED.name})`, minutes: HELD_PAYMENT.heldMinutesAgo })}
          </span>
        </div>
        {answer ? (
          <p role="status" className="m-0 flex items-center gap-2 rounded-2xl bg-surface-soft p-3 font-bold">
            {answer === 'approved' ? <CircleCheck size={20} aria-hidden className="text-safe-600" /> : <XCircle size={20} aria-hidden className="text-danger-600" />}
            {t(`alert.${answer}`, { name: PROTECTED.short })}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="safe" size="lg" onClick={() => setAnswer('approved')}>
                {t('alert.approve')}
              </Button>
              <Button variant="danger" size="lg" onClick={() => setAnswer('stopped')}>
                {t('alert.stop')}
              </Button>
            </div>
            <p className="m-0 text-[13px] text-ink-muted">{t('alert.autoCancel', { time: mm })}</p>
          </>
        )}
      </Card>
    </div>
  )
}
