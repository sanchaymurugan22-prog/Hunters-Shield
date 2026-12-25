import { CircleCheck, CircleAlert, Delete } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Avatar, Badge, Button, Card, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { findContact, UPI_REGISTRY } from '../../lib/sample'
import { useAccount } from '../account/useAccount'
import { useSettings } from '../settings/settings'
import { pausedUntilText, useIsPaused } from '../settings/pause'
import { scamSeenRecently } from '../protect/scanStore'
import { reportsFor } from '../account/community'
import { onCallNow } from '../../lib/native'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { displayName, savePayment } from './draft'
import { personalBaseline, scorePayment, type ShieldResult } from './score'
import { WhyScore } from '../shield/WhyScore'

const LEVEL_STYLE = {
  green: { badge: 'safe', ring: 'border-safe-600 text-safe-600', next: '/pay/pin' },
  amber: { badge: 'caution', ring: 'border-caution-600 text-caution-600', next: '/pay/warning' },
  red: { badge: 'danger', ring: 'border-danger-600 text-danger-600', next: '/pay/guardian' },
} as const

const MAX = 100000

/** "150000.5" → "1,50,000.5" while typing (Indian digit grouping, decimals kept as typed). */
const grouped = (text: string) => {
  const [whole, dec] = text.split('.')
  const w = whole ? Number(whole).toLocaleString('en-IN') : '0'
  return dec !== undefined ? `${w}.${dec}` : w
}

/** Keeps the typed amount tidy: digits, at most one dot, two decimals, under the UPI limit. */
function nextAmount(current: string, key: string) {
  if (key === 'del') return current.slice(0, -1)
  if (key === '.') return current.includes('.') ? current : (current || '0') + '.'
  const next = current === '0' ? key : current + key
  const [, dec] = next.split('.')
  if (dec && dec.length > 2) return current
  return Number(next) > MAX ? current : next
}

function LiveCheck({ result, amount, compact }: { result: ShieldResult; amount: number; compact: boolean }) {
  const { t } = useTranslation()
  const style = LEVEL_STYLE[result.level]
  if (compact) {
    return (
      <div className="card flex items-center gap-3 px-4 py-3" aria-live="polite">
        <span className={cn('font-display flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-extrabold', style.ring)}>
          {amount ? result.score : '–'}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-bold">{t(`amount.level.${result.level}`)}</span>
          <span className="truncate text-[13px] text-ink-muted">
            {(result.reasons.length ? result.reasons.map((r) => t(`shieldReason.${r.key}`)) : result.good.map((g) => t(`shieldGood.${g}`))).slice(0, 3).join(' · ')}
          </span>
        </span>
      </div>
    )
  }
  return (
    <Card className="flex flex-col gap-4" aria-live="polite">
      <div>
        <h2 className="m-0 text-base font-extrabold">{t('amount.liveTitle')}</h2>
        <p className="m-0 text-[13px] text-ink-muted">{t('amount.liveBody')}</p>
        {amount && result.ml !== undefined ? <p className="m-0 mt-1 text-xs font-semibold text-blue-600">{t('amount.mlChecked', { ml: result.ml })}</p> : null}
      </div>
      <div className="flex items-center gap-4">
        <span className={cn('flex size-20 shrink-0 flex-col items-center justify-center rounded-full border-[6px]', style.ring)}>
          <span className="font-display text-2xl leading-none font-extrabold">{amount ? result.score : '–'}</span>
          <span className="text-[11px] text-ink-muted">{t('amount.of100')}</span>
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Badge tone={style.badge} dot className="self-start whitespace-normal!">
            {t(`amount.level.${result.level}`)}
          </Badge>
          <span className="text-[13px] leading-[19px] text-ink-muted">{t(`amount.levelBody.${result.level}`)}</span>
        </div>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
        {result.reasons.map((r) => (
          <li key={r.key} className="flex items-start gap-2.5">
            <CircleAlert size={18} aria-hidden className={cn('mt-0.5 shrink-0', result.level === 'red' ? 'text-danger-600' : 'text-caution-600')} />
            <span className="flex-1">{t(`shieldReason.${r.key}`)}</span>
            {r.points ? <span className="font-bold text-ink-muted">+{r.points}</span> : null}
          </li>
        ))}
        {result.good.map((g) => (
          <li key={g} className="flex items-start gap-2.5">
            <CircleCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-safe-600" />
            {t(`shieldGood.${g}`)}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1.5 rounded-2xl bg-surface-soft p-3.5 text-[13px]">
        <span className="font-bold">{t('amount.coloursTitle')}</span>
        {(['green', 'amber', 'red'] as const).map((l) => (
          <span key={l} className="flex items-center gap-2">
            <span aria-hidden className={cn('size-2.5 rounded-full', l === 'green' ? 'bg-safe' : l === 'amber' ? 'bg-caution' : 'bg-danger')} />
            <strong>{t(`amount.colour.${l}`)}</strong> {t(`amount.colourMeans.${l}`)}
          </span>
        ))}
      </div>
    </Card>
  )
}

export function AmountPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const laptop = useIsLaptop()
  const [params] = useSearchParams()
  const mobile = params.get('mobile')
  const upi = (params.get('to') ?? (mobile ? `${mobile}@upi` : '')).toLowerCase()
  const name = mobile && !params.get('to') ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : displayName(upi)
  const contact = findContact(upi)
  const acct = useAccount()
  const [text, setText] = useState(() => params.get('am') ?? '')
  const [note, setNote] = useState('')
  const amount = Number(text) || 0
  const [now] = useState(() => new Date())
  const settings = useSettings()
  // Reports from other people on the Shared Scam List raise the score too.
  const [shared, setShared] = useState(0)
  // In the Android app, being on a call right now is one of the strongest scam signals.
  const [onCall, setOnCall] = useState(false)
  useEffect(() => {
    void onCallNow().then(setOnCall)
  }, [])
  useEffect(() => {
    let live = true
    if (upi) void reportsFor('upi', upi).then((n) => live && setShared(n))
    return () => {
      live = false
    }
  }, [upi])
  const result = useMemo(
    () =>
      scorePayment({
        upi,
        amount,
        at: now,
        name,
        history: acct.payments,
        usualAmount: acct.usualAmount,
        nightShift: settings.nightShift,
        trusted: settings.trusted,
        sharedReports: shared,
        onUnknownCall: onCall,
        balance: acct.balance,
        checkAbove: settings.checkAbove,
        recentScamMessage: scamSeenRecently(now),
      }),
    [upi, amount, now, name, acct.payments, acct.usualAmount, acct.balance, settings.nightShift, settings.trusted, settings.checkAbove, shared, onCall],
  )
  // A red payment still goes to Hunter Guardian first: no money moves before it, and it must get its chance to talk.
  const paused = useIsPaused()
  const tooMuch = amount > acct.balance && result.level !== 'red'

  // Typing on a laptop keyboard works on the phone-style pad too.
  useEffect(() => {
    if (laptop) return
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9.]$/.test(e.key)) setText((v) => nextAmount(v, e.key))
      else if (e.key === 'Backspace') setText((v) => nextAmount(v, 'del'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [laptop])

  if (!upi) return <Navigate to="/pay" replace />

  const pay = () => {
    savePayment({ upi, name, amount, note: note.trim() || undefined, result, onCall: onCall || undefined, at: new Date().toISOString(), facts: { reports: shared + (UPI_REGISTRY[upi]?.reports ?? 0), ...personalBaseline({ upi, history: acct.payments, usualAmount: acct.usualAmount }) } })
    void navigate(LEVEL_STYLE[result.level].next)
  }

  const receiver = (
    <div className="flex items-center gap-3">
      <Avatar name={name} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold">{name}</span>
        <span className="truncate text-[13px] text-ink-muted">{upi}</span>
      </span>
      {contact?.trust === 'trusted' ? <Badge tone="safe">{t('pay.trusted')}</Badge> : null}
    </div>
  )

  const payButton = (
    <>
    {paused ? (
      <p role="alert" className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-sm font-semibold">
        {t('amount.paused', { time: pausedUntilText(settings.pausedUntil, i18n.resolvedLanguage) })}{' '}
        <Link to="/recovery" className="font-bold text-blue-600">
          {t('amount.pausedOpen')}
        </Link>
      </p>
    ) : null}
    <Button size="lg" block disabled={!amount || tooMuch || paused} onClick={pay}>
      {amount ? t('amount.pay', { amount: rupees(amount) }) : t('amount.enter')}
    </Button>
    </>
  )

  const account = (
    <div className="flex items-center gap-3 rounded-2xl bg-surface-soft px-4 py-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#1d6fd8,#0b3f8f)] text-xs font-extrabold text-white">SBI</span>
      <span className="flex flex-1 flex-col">
        <span className="text-sm font-bold">{t('amount.from', { last4: acct.last4 })}</span>
        <span className={cn('text-[13px]', tooMuch ? 'font-semibold text-danger-600' : 'text-ink-muted')}>
          {tooMuch ? t('amount.tooMuch') : t('amount.balance', { amount: rupees(acct.balance, { paise: true }) })}
        </span>
      </span>
    </div>
  )

  if (!laptop) {
    return (
      <div className="flex min-h-[calc(100dvh-60px)] flex-col gap-4">
        <PageHeader title={t('amount.title')} backTo="/pay" />
        <Card>{receiver}</Card>
        <div className="flex flex-col items-center gap-1 py-2">
          <span className="sr-only" id="amount-label">
            {t('amount.label')}
          </span>
          <output aria-labelledby="amount-label" className={cn('font-money text-[52px] leading-none font-semibold tracking-tight', !amount && 'text-[#b6bdcc]')}>
            ₹{grouped(text)}
          </output>
        </div>
        <LiveCheck result={result} amount={amount} compact />
        {account}
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('amount.keypad')}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map((k) => (
            <button
              key={k}
              type="button"
              aria-label={k === 'del' ? t('pin.delete') : k}
              onClick={() => setText((v) => nextAmount(v, k))}
              className="flex h-13 cursor-pointer items-center justify-center rounded-2xl border-0 bg-white/70 text-2xl font-semibold text-ink shadow-[0_1px_0_rgb(17_24_64/0.06)] active:scale-95"
            >
              {k === 'del' ? <Delete size={24} aria-hidden /> : k}
            </button>
          ))}
        </div>
        {payButton}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('amount.laptopTitle')} crumbs={[{ label: t('nav.home'), to: '/' }, { label: t('pay.title'), to: '/pay' }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <Card padding="lg" className="flex flex-col gap-5">
          {receiver}
          <label className="flex flex-col gap-2">
            <span className="text-sm font-bold">{t('amount.label')}</span>
            <span className="flex items-center gap-2 rounded-2xl border border-line bg-white px-5 py-3 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
              <span className="font-money text-4xl font-semibold text-ink-muted">₹</span>
              <input
                autoFocus
                inputMode="decimal"
                value={text}
                onChange={(e) => setText(e.target.value.replace(/[^0-9.]/g, '').replace(/^(\d*\.\d{0,2}).*$/, '$1'))}
                placeholder="0"
                className="font-money min-w-0 flex-1 border-0 bg-transparent text-5xl font-semibold text-ink outline-none"
              />
            </span>
          </label>
          <div className="flex gap-2">
            {[500, 1000, 2000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setText(String(v))}
                className="cursor-pointer rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-ink hover:border-blue-500"
              >
                {rupees(v)}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-bold">{t('amount.note')}</span>
            <input
              value={note}
              maxLength={50}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('amount.notePlaceholder')}
              className="h-12 rounded-2xl border border-line bg-white px-4 text-base outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>
          {account}
          {payButton}
        </Card>
        <div className="flex flex-col gap-6">
          <LiveCheck result={result} amount={amount} compact={false} />
          {amount ? <WhyScore result={result} /> : null}
        </div>
      </div>
    </div>
  )
}
