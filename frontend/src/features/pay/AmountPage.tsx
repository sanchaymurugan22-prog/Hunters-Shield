import { ChevronDown, CircleCheck, CircleAlert, Delete, Loader2, Mic } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Avatar, Badge, Button, Card, PageHeader } from '../../components/ui'
import { guardianReply } from '../../lib/agents'
import { canListen, listen } from '../../lib/voice'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { findContact, UPI_REGISTRY } from '../../lib/sample'
import { bankOf, useAccount } from '../account/useAccount'
import { useSettings } from '../settings/settings'
import { pausedUntilText, useIsPaused } from '../settings/pause'
import { scamSeenRecently } from '../protect/scanStore'
import { useReports } from '../account/community'
import { PAY_APPS, useApps } from '../account/apps'
import { DEMO_UID, MAIN } from '../account/ledger'
import { ScamLabel } from '../shield/ScamLabel'
import { isAndroidApp, onCallNow } from '../../lib/native'
import { microphone, useLiveCall } from './call'
import { OnCallDialog } from './OnCallDialog'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { checkNeeded, noteProblem, sentToday, type NoteProblem } from './checks'
import { displayName, pinStep, savePayment, type PaymentDraft } from './draft'
import { guardianRules, isEveryday } from './guardianRules'
import { NewReceiverDialog } from './NewReceiverDialog'
import { personalBaseline, scorePayment, type ShieldResult } from './score'
import { WhyDetails, WhyScore } from '../shield/WhyScore'

const LEVEL_STYLE = {
  green: { badge: 'safe', ring: 'border-safe-600 text-safe-600' },
  amber: { badge: 'caution', ring: 'border-caution-600 text-caution-600' },
  red: { badge: 'danger', ring: 'border-danger-600 text-danger-600' },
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
  const [open, setOpen] = useState(false)
  if (compact) {
    const why = [...result.reasons.map((r) => t(`shieldReason.${r.key}`)), ...(result.reasons.length ? [] : result.good.map((g) => t(`shieldGood.${g}`)))]
    const more = !!amount && (why.length > 2 || (result.ml !== undefined && !!result.factors?.length))
    return (
      <div className="card flex flex-col gap-3 px-4 py-3">
        <div className="flex items-start gap-3" aria-live="polite">
          <span className={cn('font-display flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-extrabold', style.ring)}>
            {amount ? result.score : '–'}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm font-bold">{t(`amount.level.${result.level}`)}</span>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-[13px] leading-[18px] text-ink-muted">
              {why.slice(0, open ? undefined : 2).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </span>
        </div>
        {more ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="-my-1 flex min-h-11 cursor-pointer items-center gap-2 border-0 border-t border-line bg-transparent p-0 text-left text-sm font-bold text-blue-600"
          >
            <span className="flex-1">{t('why.title')}</span>
            <ChevronDown size={18} aria-hidden className={cn('shrink-0 transition', open && 'rotate-180')} />
          </button>
        ) : null}
        {more && open ? <WhyDetails result={result} /> : null}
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
  const [noteError, setNoteError] = useState<NoteProblem | null>(null)
  const [hearing, setHearing] = useState(false)
  const [asking, setAsking] = useState<'new' | 'call' | null>(null)
  const [micTaken, setMicTaken] = useState(false)
  const [busy, setBusy] = useState(false)
  const apps = useApps(acct.uid)
  /** `bank:<account id>` or `app:<app id>`. */
  const [from, setFrom] = useState(`bank:${MAIN}`)
  const amount = Number(text) || 0
  const [now] = useState(() => new Date())
  const settings = useSettings()
  // What other people reported about this receiver: shown to everyone, and it raises the score.
  const info = useReports(upi)
  const shared = Math.max(0, info.count - (UPI_REGISTRY[upi]?.reports ?? 0))
  // The Android app sees a call by itself (it asks for the phone permission once). The website has to ask.
  const live = useLiveCall()
  const onCall = live.kind !== 'none'
  useEffect(() => {
    void onCallNow()
  }, [])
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
  // Any payment that needs the voice check goes there first: no money moves before it, and it must get its chance to talk.
  const paused = useIsPaused()
  const app = from.startsWith('app:') ? PAY_APPS.find((a) => `app:${a.id}` === from) : undefined
  const account = acct.accounts.find((a) => `bank:${a.id}` === from) ?? acct.accounts[0]
  const already = sentToday([...acct.payments, ...apps.sent], upi, now)
  const need = checkNeeded(amount, already, settings.checkAbove)
  // On a call, every payment is checked, even ₹10 to family: scammers stay on the line while people pay.
  const guarded = result.level === 'red' || need !== 'light' || onCall
  const tooMuch = !app && !!account && amount > account.balance && result.level !== 'red'
  const { timesPaid } = personalBaseline({ upi, history: [...acct.payments, ...apps.sent.map((p) => ({ ...p }))], usualAmount: acct.usualAmount })
  // The demo account comes with people it already "paid". Everyone else is asked before paying someone for the first time.
  const isNew = timesPaid === 0 && !(acct.uid === DEMO_UID && contact)

  // Typing on a laptop keyboard works on the phone-style pad too.
  useEffect(() => {
    if (laptop) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, dialog')) return
      if (/^[0-9.]$/.test(e.key)) setText((v) => nextAmount(v, e.key))
      else if (e.key === 'Backspace') setText((v) => nextAmount(v, 'del'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [laptop])

  if (!upi) return <Navigate to="/pay" replace />

  const start = async (told = false) => {
    setAsking(null)
    const words = note.trim()
    const draft: PaymentDraft = {
      upi,
      name,
      amount,
      note: words,
      result,
      onCall: onCall || told || undefined,
      callTold: told || undefined,
      at: new Date().toISOString(),
      facts: { reports: info.count, ...personalBaseline({ upi, history: acct.payments, usualAmount: acct.usualAmount }) },
      check: need,
      sentToday: need === 'split' ? already : undefined,
      account: app ? undefined : account?.id,
      app: app ? { id: app.id, name: app.name || t('apps.other'), upi: apps.upi[app.id] ?? '' } : undefined,
    }
    const go = (to: string, cleared = false) => {
      savePayment({ ...draft, cleared })
      void navigate(to)
    }
    if (guarded || told) return go('/pay/guardian')
    // Under ₹5,000 the note gets a light check: our rules at once, and the AI too when the reason isn't an everyday one.
    if (guardianRules([words], result.score) === 'scam') return go('/pay/guardian')
    if (!isEveryday(words)) {
      setBusy(true)
      const ai = await guardianReply(
        {
          amount,
          payee: name,
          score: result.score,
          reasons: result.reasons.map((x) => x.key),
          conversation: [
            { role: 'guardian', text: t('amount.noteAsk', { lng: 'en' }) },
            { role: 'person', text: words },
          ],
          language: i18n.resolvedLanguage ?? 'en',
          reports: draft.facts?.reports,
          times_paid: draft.facts?.timesPaid,
          usual_amount: draft.facts?.usual,
        },
        3500,
      )
      setBusy(false)
      if (ai?.verdict === 'scam') return go('/pay/guardian')
    }
    const warn = result.level === 'amber' && result.scamSign
    return go(warn ? '/pay/warning' : pinStep(draft), !warn)
  }

  /** A browser can't see calls, so for the payments scammers want it asks: big ones, new people and reported ones. */
  const afterNew = () => {
    if (isAndroidApp()) return void start()
    const always = guarded || isNew || info.count > 0
    if (always) setAsking('call')
    // For small payments to people they know, it asks only when the microphone says that a call is probably on.
    void microphone().then((m) => {
      setMicTaken(m === 'taken')
      if (always) return
      if (m === 'taken') setAsking('call')
      else void start()
    })
  }

  const pay = () => {
    const problem = noteProblem(note)
    setNoteError(problem)
    if (problem) return document.getElementById('pay-note')?.focus()
    if (isNew) return setAsking('new')
    afterNew()
  }

  const speakNote = async () => {
    setHearing(true)
    const heard = await listen(i18n.resolvedLanguage ?? 'en')
    setHearing(false)
    if (!heard) return
    setNote(heard.slice(0, 120))
    setNoteError(null)
  }

  const receiver = (
    <div className="flex items-center gap-3">
      <Avatar name={name} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold">{name}</span>
        <span className="truncate text-[13px] text-ink-muted">{upi}</span>
      </span>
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
    <Button
      size="lg"
      block
      disabled={!amount || tooMuch || paused || busy}
      onClick={pay}
      icon={busy ? <Loader2 size={20} aria-hidden className="animate-spin" /> : undefined}
    >
      {busy ? t('amount.checkingNote') : amount ? t('amount.pay', { amount: rupees(amount) }) : t('amount.enter')}
    </Button>
    {asking === 'new' ? <NewReceiverDialog name={name} upi={upi} amount={amount} onYes={afterNew} onNo={() => setAsking(null)} /> : null}
    {asking === 'call' ? <OnCallDialog likely={micTaken} onYes={() => void start(true)} onNo={() => void start()} onClose={() => setAsking(null)} /> : null}
    </>
  )

  const noteField = (
    <div className="flex flex-col gap-2">
      <label htmlFor="pay-note" className="text-sm font-bold">
        {t('amount.note')}
      </label>
      <span
        className={cn(
          'flex h-13 items-center gap-1 rounded-2xl border bg-white pr-1.5 pl-4 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100',
          noteError ? 'border-danger-600' : 'border-line',
        )}
      >
        <input
          id="pay-note"
          value={note}
          maxLength={120}
          autoComplete="off"
          onChange={(e) => {
            setNote(e.target.value)
            setNoteError(null)
          }}
          aria-invalid={noteError ? true : undefined}
          aria-describedby="pay-note-help"
          placeholder={hearing ? t('guardian.listening') : t('amount.notePlaceholder')}
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
        />
        {canListen() ? (
          <button
            type="button"
            aria-label={t('amount.noteSpeak')}
            aria-pressed={hearing}
            onClick={() => void speakNote()}
            className={cn('flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border-0', hearing ? 'bg-danger text-white' : 'bg-blue-100 text-blue-600')}
          >
            <Mic size={20} aria-hidden />
          </button>
        ) : null}
      </span>
      <span id="pay-note-help" role={noteError ? 'alert' : undefined} className={cn('text-[13px] leading-[19px]', noteError ? 'font-semibold text-danger-600' : 'text-ink-muted')}>
        {noteError === 'secret' ? t('notice.secret') : noteError === 'distress' ? t('notice.distress') : noteError ? t('amount.noteShort') : amount && guarded ? t('amount.willAsk') : t(canListen() ? 'amount.noteHelp' : 'amount.noteHelpType')}
      </span>
    </div>
  )

  const connected = PAY_APPS.filter((a) => apps.upi[a.id])
  const payFrom = (
    <div className="flex flex-col gap-2">
      <label htmlFor="pay-from" className="text-sm font-bold">
        {t('amount.payFrom')}
      </label>
      <select id="pay-from" value={from} onChange={(e) => setFrom(e.target.value)} className="h-13 w-full rounded-2xl border border-line bg-white px-4 text-base font-semibold text-ink outline-none focus:border-blue-500">
        {acct.accounts.map((a) => (
          <option key={a.id} value={`bank:${a.id}`}>
            {bankOf(a.bankCode).label} ••{a.last4}
          </option>
        ))}
        {connected.map((a) => (
          <option key={a.id} value={`app:${a.id}`}>
            {a.name || t('apps.other')} · {apps.upi[a.id]}
          </option>
        ))}
      </select>
      {tooMuch ? (
        <span role="alert" className="text-[13px] font-semibold text-danger-600">
          {t('amount.tooMuch')}
        </span>
      ) : null}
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
        <ScamLabel info={info} />
        {noteField}
        {payFrom}
        <LiveCheck result={result} amount={amount} compact />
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
          <ScamLabel info={info} />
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
          {noteField}
          {payFrom}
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
