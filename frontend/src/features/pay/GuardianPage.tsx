import { Clock, Mic, Phone, PhoneOff, ShieldAlert, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button, Card, StatusHero } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { PAYMENTS } from '../../lib/sample'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { readPayment, savePayment, type PaymentDraft } from './draft'

const FAMILY_PHONE = 'tel:+919876500011'

/** The scam this screen stops in the designs, used when it is opened directly (demo, tests). */
const DEMO: PaymentDraft = {
  upi: 'rbi.safe.acc@ybl',
  name: 'RBI Safe Account',
  amount: 48000,
  result: { score: 94, level: 'red', reasons: PAYMENTS[0].reasons ?? [], good: [] },
}

type Step = 'asking' | 'answered' | 'callerAsked' | 'hungUp'

/**
 * Red: Hunter Guardian steps in before the PIN. It puts the call on hold, asks the person
 * who wants the money and why, then asks the caller for official details. Scammers hang up.
 * Part A plays the conversation from the design; the Gemini agent and voice arrive in steps 17–18.
 */
export function GuardianPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const laptop = useIsLaptop()
  const [draft] = useState(() => {
    const d = readPayment()
    return d?.result?.level === 'red' ? d : DEMO
  })
  const result = draft.result!
  const [answer, setAnswer] = useState('')
  const [said, setSaid] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('asking')
  const [waitUntil, setWaitUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const english = i18n.resolvedLanguage === 'en'

  useEffect(() => {
    if (step === 'answered') {
      const timer = setTimeout(() => setStep('callerAsked'), 1200)
      return () => clearTimeout(timer)
    }
    if (step === 'callerAsked') {
      const timer = setTimeout(() => setStep('hungUp'), 2200)
      return () => clearTimeout(timer)
    }
  }, [step])

  useEffect(() => {
    if (!waitUntil) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waitUntil])

  const send = (text: string) => {
    if (!text.trim()) return
    setSaid(text.trim())
    setAnswer('')
    setStep('answered')
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(answer)
  }
  const cancel = () => {
    savePayment({ ...draft, at: new Date().toISOString() })
    void navigate('/pay/stopped', { replace: true })
  }
  const left = waitUntil ? Math.max(0, waitUntil - now) : 0
  const mm = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`

  const callCard = (
    <div className={cn('flex items-center gap-3 rounded-2xl px-4 py-3', step === 'hungUp' ? 'bg-white/10' : 'bg-danger/90')}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
        {step === 'hungUp' ? <PhoneOff size={20} aria-hidden /> : <Phone size={20} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-bold">{t('guardian.call', { number: '+91 90xxx x2741' })}</span>
        <span className="truncate text-xs opacity-85">{t('guardian.callInfo', { count: 14 })}</span>
      </span>
      <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-extrabold tracking-wide">
        {step === 'hungUp' ? t('guardian.ended') : t('guardian.hold')}
      </span>
    </div>
  )

  const conversation = (
    <div className="flex flex-col gap-3" aria-live="polite">
      <div className="flex gap-2.5">
        <span className="bg-brand flex size-9 shrink-0 items-center justify-center rounded-full text-white">
          <Sparkles size={18} aria-hidden />
        </span>
        <div className="flex flex-col gap-1 rounded-2xl rounded-tl-md bg-white/12 px-4 py-3">
          <span className="text-[17px] font-semibold">{t('guardian.question')}</span>
          {!english ? <span lang="en" className="text-[13px] opacity-75">Who asked you to send this money, and why?</span> : null}
        </div>
      </div>
      {said ? (
        <div className="ml-10 self-end rounded-2xl rounded-tr-md bg-white px-4 py-3 text-[15px] text-ink">
          <span className="block text-[11px] font-extrabold tracking-wide text-ink-muted">{t('guardian.you')}</span>
          {said}
        </div>
      ) : null}
      {step !== 'asking' ? (
        <div className="flex gap-2.5">
          <span className="bg-brand flex size-9 shrink-0 items-center justify-center rounded-full text-white">
            <Sparkles size={18} aria-hidden />
          </span>
          <p className="m-0 rounded-2xl rounded-tl-md bg-white/12 px-4 py-3 text-[15px]">{t('guardian.reply')}</p>
        </div>
      ) : null}
      {step === 'callerAsked' || step === 'hungUp' ? (
        <div className="rounded-2xl border border-white/15 bg-white/6 px-4 py-3">
          <span className="text-[11px] font-extrabold tracking-wide text-[#ffd29a]">{t('guardian.toCaller')}</span>
          <p className="m-0 mt-1 text-sm">“{t('guardian.callerLine')}”</p>
        </div>
      ) : null}
      {step === 'hungUp' ? (
        <p role="status" className="m-0 flex items-center gap-2 self-center rounded-full bg-[#34d399]/20 px-4 py-2 text-sm font-bold text-[#7ee2b0]">
          <PhoneOff size={16} aria-hidden />
          {t('guardian.hungUp')}
        </p>
      ) : null}
      {step === 'asking' ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => send(t('guardian.sampleAnswer'))}
            className="cursor-pointer self-start rounded-2xl border border-white/20 bg-white/8 px-3.5 py-2 text-left text-[13px] text-white hover:bg-white/14"
          >
            {t('guardian.sampleAnswer')}
          </button>
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/8 p-1.5 pl-4">
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              aria-label={t('guardian.answerLabel')}
              placeholder={t('guardian.answerLabel')}
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-white outline-none placeholder:text-white/55"
            />
            <button type="button" aria-label={t('guardian.speak')} title={t('guardian.voiceSoon')} className="flex size-10 cursor-pointer items-center justify-center rounded-xl border-0 bg-white/15 text-white">
              <Mic size={20} aria-hidden />
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )

  const risk = (
    <StatusHero tone="danger" className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <span className="font-display flex size-18 shrink-0 items-center justify-center rounded-full border-[6px] border-white/85 text-[28px] font-extrabold">
          {result.score}
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-extrabold tracking-[0.8px] opacity-90">{t('guardian.redTag')}</span>
          <span className="text-lg leading-6 font-extrabold">{t('guardian.pattern')}</span>
        </div>
      </div>
      <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
        {result.reasons.slice(0, 4).map((r) => (
          <li key={r.key}>{t(`payment.reason.${r.key}`, { defaultValue: t(`shieldReason.${r.key}`) })}</li>
        ))}
      </ul>
      <p className="m-0 rounded-2xl bg-white/14 px-3.5 py-2.5 text-sm font-semibold">{t('guardian.rule')}</p>
    </StatusHero>
  )

  const actions = (
    <div className="flex flex-col gap-3">
      <Button size="lg" variant="danger" block icon={<PhoneOff size={20} aria-hidden />} onClick={cancel}>
        {t('guardian.cut')}
      </Button>
      <a href={FAMILY_PHONE} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white text-base font-bold text-ink no-underline">
        <Phone size={20} aria-hidden />
        {t('guardian.callFamily', { name: 'Arjun' })}
      </a>
      {waitUntil ? (
        <p role="status" className="m-0 flex items-center justify-center gap-2 rounded-2xl bg-surface-soft px-4 py-3 text-sm font-semibold">
          <Clock size={18} aria-hidden className="text-caution-600" />
          {t('guardian.waiting', { time: mm })}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setWaitUntil(Date.now() + 30 * 60 * 1000)}
          className="cursor-pointer border-0 bg-transparent py-2 text-sm font-semibold text-ink-muted underline"
        >
          {t('guardian.wait')}
        </button>
      )}
    </div>
  )

  const header = (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-sm font-bold text-[#ffd29a]">
        <ShieldAlert size={18} aria-hidden />
        {t('guardian.name')}
      </span>
      <h1 className="m-0 text-2xl font-extrabold">{t('guardian.title')}</h1>
      <p className="m-0 text-sm text-[#c7d2fe]">{t('guardian.paused', { amount: rupees(draft.amount), upi: draft.upi })}</p>
    </div>
  )

  if (!laptop) {
    return (
      <div className="bg-mesh-dark fixed inset-0 z-40 flex flex-col gap-4 overflow-y-auto px-5 pt-5 pb-8 text-white">
        {callCard}
        {header}
        {conversation}
        {risk}
        <Card className="text-ink">{actions}</Card>
      </div>
    )
  }

  return (
    <div className="bg-mesh-dark fixed inset-0 z-40 overflow-y-auto text-white">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-10 py-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <div className="flex flex-col gap-5">
          {header}
          <section className="flex flex-col gap-4 rounded-[28px] border border-white/12 bg-white/5 p-6 backdrop-blur-md">
            <span className="text-xs font-bold text-[#a9b3d6]">{t('guardian.speaking')}</span>
            {conversation}
          </section>
        </div>
        <aside className="flex flex-col gap-4">
          {callCard}
          {risk}
          <Card className="text-ink">{actions}</Card>
        </aside>
      </div>
    </div>
  )
}
