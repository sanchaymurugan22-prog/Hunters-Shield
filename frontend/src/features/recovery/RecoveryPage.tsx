import { BellRing, CircleCheck, FileText, Landmark, Lock, PauseCircle, Phone } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ButtonLink, Card, StatusHero } from '../../components/ui'
import { cn } from '../../lib/cn'
import { localeFor, rupees } from '../../lib/format'
import { useAccount } from '../account/useAccount'
import { pausedUntilText, pausePayments, resumePayments, useIsPaused } from '../settings/pause'
import { useSettings } from '../settings/settings'
import type { Payment } from '../../lib/sample'
import { alertFamily, useFamily } from '../account/community'
import { isDemo, lostPayments, NOW } from './myCase'
import { GUARDIAN } from '../family/data'

/** Time since the scam payment, counted live, because the first hour matters most. */
function useElapsed(start: number, language: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const mins = Math.max(0, Math.floor((now - start) / 60_000))
  const days = Math.floor(mins / 1440)
  if (days >= 2) return { label: new Intl.NumberFormat(localeFor(language), { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(days), mins }
  return { label: `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`, mins }
}

export function RecoveryPage() {
  const { t, i18n } = useTranslation()
  const account = useAccount()
  const family = useFamily()
  const paused = useIsPaused()
  const { pausedUntil } = useSettings()
  const payments = lostPayments(account.payments)
  const [chosen, setPicked] = useState<string | null>(null)
  const [called, setCalled] = useState(false)
  const [told, setTold] = useState(false)
  const payment: Payment | undefined = payments.find((p) => p.id === chosen) ?? payments[0]
  const picked = payment?.id
  const elapsed = useElapsed(payment ? new Date(payment.at).getTime() : NOW, i18n.resolvedLanguage ?? 'en')

  // The demo has Arjun; a real account tells whoever protects it, or has no one to tell yet.
  const guardian = isDemo() ? GUARDIAN.short : family?.guardians[0]?.toName
  const tell = () => {
    void alertFamily('warned', payment?.amount ?? 0, payment?.name ?? '', family?.guardians.map((g) => g.to) ?? [], account.name).catch(() => {})
    setTold(true)
  }

  const steps: { key: string; icon: typeof Phone; done?: boolean; action?: ReactNode }[] = [
    {
      key: 'pause',
      icon: PauseCircle,
      done: paused,
      action: paused ? (
        <Button variant="ghost" onClick={resumePayments}>
          {t('recovery.resume')}
        </Button>
      ) : (
        <Button variant="secondary" onClick={pausePayments}>
          {t('recovery.pauseNow')}
        </Button>
      ),
    },
    {
      key: 'call',
      icon: Phone,
      done: called,
      action: (
        <ButtonLink to="tel:1930" variant="danger" onClick={() => setCalled(true)} icon={<Phone size={16} aria-hidden />}>
          {t('recovery.call')}
        </ButtonLink>
      ),
    },
    { key: 'complaint', icon: FileText, action: <ButtonLink to={payment ? `/recovery/complaint?payment=${payment.id}` : '/recovery/complaint'} variant="secondary">{t('recovery.review')}</ButtonLink> },
    { key: 'bank', icon: Landmark, action: <ButtonLink to={payment ? `/recovery/complaint?payment=${payment.id}&to=bank` : '/recovery/complaint'} variant="secondary">{t('recovery.review')}</ButtonLink> },
    { key: 'evidence', icon: Lock, action: <ButtonLink to="/evidence" variant="ghost">{t('recovery.open')}</ButtonLink> },
  ]

  return (
    <div className="flex flex-col gap-6">
      <StatusHero tone="danger" className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-extrabold tracking-[0.8px] text-white/80">{t('nav.recovery')}</span>
          <h1 className="m-0 text-[26px] leading-tight font-extrabold lg:text-[32px]">{t('recovery.title')}</h1>
          <p className="m-0 max-w-xl text-[15px] opacity-95">{t('recovery.body')}</p>
        </div>
        <div className="flex flex-col items-start rounded-2xl bg-white/15 px-5 py-4 lg:items-center">
          <span className="text-xs font-bold opacity-90">{t('recovery.since')}</span>
          <span className="font-money text-[40px] leading-none font-semibold" aria-live="off">
            {elapsed.label}
          </span>
          <span className="text-xs font-bold opacity-90">{elapsed.mins < 60 ? t('recovery.firstHour') : t('recovery.stillAct')}</span>
        </div>
      </StatusHero>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <Card padding="lg" className="flex flex-col gap-1">
          <h2 className="m-0 mb-2 text-base font-extrabold">{t('recovery.steps')}</h2>
          <ol className="m-0 flex list-none flex-col p-0">
            {steps.map(({ key, icon: Icon, done, action }, i) => (
              <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-3.5 last:border-0">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold',
                    done ? 'bg-safe-100 text-safe-600' : 'bg-blue-100 text-blue-600',
                  )}
                >
                  {done ? <CircleCheck size={20} aria-label={t('recovery.done')} /> : i + 1}
                </span>
                <span className="flex min-w-[12rem] flex-1 flex-col">
                  <span className="flex items-center gap-2 font-bold">
                    <Icon size={16} aria-hidden className="shrink-0 text-ink-muted" />
                    {t(`recovery.step.${key}.title`)}
                  </span>
                  <span className="text-sm text-ink-muted">{t(key === 'pause' && paused ? 'recovery.step.pause.on' : `recovery.step.${key}.body`, { amount: payment ? rupees(payment.amount) : '₹…', time: pausedUntilText(pausedUntil, i18n.resolvedLanguage), bank: account.bank.name })}</span>
                </span>
                {action ? <span className="ml-13 sm:ml-0">{action}</span> : null}
              </li>
            ))}
          </ol>
        </Card>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('recovery.which')}</h2>
            {payments.length ? null : <p className="m-0 text-sm text-ink-muted">{t('recovery.noPayments')}</p>}
            {payments.map((p) => (
              <label
                key={p.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5',
                  picked === p.id ? 'border-blue-500 bg-blue-100/50' : 'border-line bg-white',
                )}
              >
                <input type="radio" name="payment" value={p.id} checked={picked === p.id} onChange={() => setPicked(p.id)} className="size-5 accent-blue-600" />
                <span className="flex flex-col">
                  <span className="font-bold">
                    {rupees(p.amount)} {t('alert.to', { name: p.name })}
                  </span>
                  <span className="text-[13px] text-ink-muted">{new Date(p.at).toLocaleString(localeFor(i18n.resolvedLanguage ?? 'en'), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                </span>
              </label>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('recovery.notAlone')}</h2>
            <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('recovery.notAloneBody')}</p>
            {!guardian ? null : told ? (
              <p role="status" className="m-0 flex items-center gap-2 text-sm font-bold text-safe-600">
                <CircleCheck size={18} aria-hidden />
                {t('recovery.told', { name: guardian })}
              </p>
            ) : (
              <Button variant="secondary" icon={<BellRing size={18} aria-hidden />} onClick={tell}>
                {t('recovery.alert', { name: guardian })}
              </Button>
            )}
          </Card>
          <ButtonLink to="tel:1930" variant="danger" size="lg" block icon={<Phone size={20} aria-hidden />} className="lg:hidden">
            {t('recovery.callNow')}
          </ButtonLink>
        </aside>
      </div>
    </div>
  )
}
