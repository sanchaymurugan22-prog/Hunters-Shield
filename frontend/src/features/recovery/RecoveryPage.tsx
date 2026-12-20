import { BellRing, CircleCheck, FileText, Landmark, Lock, PauseCircle, Phone } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ButtonLink, Card, StatusHero } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { GUARDIAN } from '../family/data'

const PAYMENTS = [
  { id: 'olx', amount: 12000, to: 'olx.buyer.pay@okhdfc', when: 'today' },
  { id: 'anna', amount: 640, to: 'Anna Stores', when: 'dec8' },
] as const

/** Minutes since the scam payment, counted live, because the first hour matters most. */
function useElapsed(startMinutesAgo: number) {
  const [start] = useState(() => Date.now() - startMinutesAgo * 60_000)
  const [now, setNow] = useState(start + startMinutesAgo * 60_000)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const mins = Math.floor((now - start) / 60_000)
  return { label: `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`, mins }
}

export function RecoveryPage() {
  const { t } = useTranslation()
  const elapsed = useElapsed(12)
  const [picked, setPicked] = useState<string>('olx')
  const [called, setCalled] = useState(false)
  const [told, setTold] = useState(false)
  const payment = PAYMENTS.find((p) => p.id === picked) ?? PAYMENTS[0]

  const steps: { key: string; icon: typeof Phone; done?: boolean; action?: ReactNode }[] = [
    { key: 'pause', icon: PauseCircle, done: true },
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
    { key: 'complaint', icon: FileText, action: <ButtonLink to="/recovery/complaint" variant="secondary">{t('recovery.review')}</ButtonLink> },
    { key: 'bank', icon: Landmark, action: <ButtonLink to="/recovery/complaint?to=bank" variant="secondary">{t('recovery.review')}</ButtonLink> },
    { key: 'evidence', icon: Lock, done: true, action: <ButtonLink to="/evidence" variant="ghost">{t('recovery.open')}</ButtonLink> },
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
                  <span className="text-sm text-ink-muted">{t(`recovery.step.${key}.body`, { amount: rupees(payment.amount) })}</span>
                </span>
                {action ? <span className="ml-13 sm:ml-0">{action}</span> : null}
              </li>
            ))}
          </ol>
        </Card>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('recovery.which')}</h2>
            {PAYMENTS.map((p) => (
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
                    {rupees(p.amount)} {t('alert.to', { name: p.to })}
                  </span>
                  <span className="text-[13px] text-ink-muted">{t(`recovery.when.${p.when}`)}</span>
                </span>
              </label>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('recovery.notAlone')}</h2>
            <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('recovery.notAloneBody')}</p>
            {told ? (
              <p role="status" className="m-0 flex items-center gap-2 text-sm font-bold text-safe-600">
                <CircleCheck size={18} aria-hidden />
                {t('recovery.told', { name: GUARDIAN.short })}
              </p>
            ) : (
              <Button variant="secondary" icon={<BellRing size={18} aria-hidden />} onClick={() => setTold(true)}>
                {t('recovery.alert', { name: GUARDIAN.short })}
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
