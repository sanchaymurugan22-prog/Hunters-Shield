import { CircleCheck, Clock, ListChecks, Mic, Phone, PhoneOff, ShieldAlert, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button, Card, StatusHero } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { PAYMENTS } from '../../lib/sample'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { alertFamily, useFamily } from '../account/community'
import { CASE } from '../family/data'
import { recordPayment } from '../account/ledger'
import { useAccount } from '../account/useAccount'
import { guardianReply, type AgentStep, type GuardianTurn } from '../../lib/agents'
import { checkInput } from '../../lib/guardrails'
import { endCallNow } from '../../lib/native'
import { canListen, listen, speak, stopSpeaking } from '../../lib/voice'
import { WhyScore } from '../shield/WhyScore'
import { readPayment, savePayment, type PaymentDraft } from './draft'
import { guardianRules, type GuardianVerdict } from './guardianRules'

const FAMILY_PHONE = 'tel:+919876500011'

/** The scam this screen stops in the designs, used when it is opened directly (demo, tests). */
const DEMO: PaymentDraft = {
  upi: 'rbi.safe.acc@ybl',
  name: 'RBI Safe Account',
  amount: 48000,
  result: { score: 94, level: 'red', reasons: PAYMENTS[0].reasons ?? [], good: [], scamSign: true },
  onCall: true,
  caller: CASE.caller,
}

type Step = 'asking' | 'thinking' | 'answered' | 'callerAsked' | 'hungUp' | 'cleared'

/**
 * Red: Hunter Guardian steps in before the PIN. It puts the call on hold, asks the person
 * who wants the money and why, then asks the caller for official details. Scammers hang up.
 * The conversation runs on the Gemini agent when the backend is reachable, and on the same rules in the
 * app when it is not. Guardian speaks its questions aloud and can listen to the answer.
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
  /** A clear scam sign, or only an unusual payment that deserves a question? The words on screen differ. */
  const sure = result.scamSign ?? true
  const arrest = sure && result.reasons.some((r) => r.key === 'authorityName' || r.key === 'reportedCall')
  const sample = t(arrest ? 'guardian.sampleAnswer' : 'guardian.sampleShop')
  const [answer, setAnswer] = useState('')
  /** What the agent looked up, by the turn it came before. */
  const [looked, setLooked] = useState<Record<number, AgentStep[]>>({})
  const [turns, setTurns] = useState<GuardianTurn[]>(() => [{ role: 'guardian', text: t('guardian.question') }])
  const [step, setStep] = useState<Step>('asking')
  const [listening, setListening] = useState(false)
  const [voiceOn, setVoiceOn] = useState(false)
  const lang = i18n.resolvedLanguage ?? 'en'
  const family = useFamily()
  const me = useAccount()
  const [waitUntil, setWaitUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const english = i18n.resolvedLanguage === 'en'

  useEffect(() => {
    if (step === 'answered' && draft.onCall) {
      const timer = setTimeout(() => setStep('callerAsked'), 1200)
      return () => clearTimeout(timer)
    }
    if (step === 'callerAsked') {
      const timer = setTimeout(() => setStep('hungUp'), 2200)
      return () => clearTimeout(timer)
    }
  }, [step, draft.onCall])

  useEffect(() => {
    if (!waitUntil) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waitUntil])

  const say = (text: string) => {
    if (voiceOn) speak(text, lang)
  }

  useEffect(() => () => stopSpeaking(), [])

  const send = async (text: string) => {
    const clean = text.trim()
    if (!clean || step !== 'asking') return
    const conversation: GuardianTurn[] = [...turns, { role: 'person', text: clean }]
    setTurns(conversation)
    setAnswer('')
    setStep('thinking')
    const answers = conversation.filter((x) => x.role === 'person').map((x) => x.text)
    // Someone in danger is answered at once, even offline. The payment simply stays on hold.
    const local = checkInput(clean)
    if (local === 'distress') {
      const reply = t('notice.distress')
      setTurns([...conversation, { role: 'guardian', text: reply }])
      say(reply)
      return setStep('asking')
    }
    const ai = await guardianReply({
      amount: draft.amount,
      payee: draft.name,
      score: result.score,
      reasons: result.reasons.map((r) => r.key),
      conversation,
      language: lang,
      reports: draft.facts?.reports,
      times_paid: draft.facts?.timesPaid,
      usual_amount: draft.facts?.usual,
      unusual: result.unusual,
    })
    const notice = ai?.notice ?? local
    let verdict: GuardianVerdict = ai?.verdict ?? guardianRules(answers, result.score)
    // A secret or a trick in the answer never clears a payment.
    if (notice && verdict === 'safe') verdict = 'ask'
    if (ai?.steps.length) setLooked((l) => ({ ...l, [conversation.length]: ai.steps }))
    const reply =
      notice && notice !== 'not_found' && !(notice === 'secret' && ai?.by === 'ai') && verdict !== 'scam'
        ? t(`notice.${notice}`)
        : ai?.reply ?? t(verdict === 'scam' ? (draft.onCall ? 'guardian.reply' : 'guardian.replyNoCall') : verdict === 'safe' ? 'guardian.clearReply' : 'guardian.askMore')
    setTurns([...conversation, { role: 'guardian', text: reply }])
    say(reply)
    setStep(verdict === 'scam' ? 'answered' : verdict === 'safe' ? 'cleared' : 'asking')
  }

  const voiceAnswer = async () => {
    setVoiceOn(true)
    setListening(true)
    const heard = await listen(lang)
    setListening(false)
    if (heard) void send(heard)
  }

  const proceed = () => {
    savePayment({ ...draft })
    void navigate('/pay/pin', { replace: true })
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(answer)
  }
  // Only ordinary answers go into the complaint: never a PIN, an OTP or something said in distress.
  const said = turns.filter((x) => x.role === 'person' && checkInput(x.text) === null).map((x) => x.text)
  const cancel = () => {
    // In the Android app this ends the scammer's call; on the website the person hangs up.
    void endCallNow()
    const at = new Date().toISOString()
    // The stopped payment goes in the history (no money moves); if it can't be saved, the person is still protected.
    void recordPayment({
      name: draft.name,
      upi: draft.upi,
      amount: draft.amount,
      status: 'stopped',
      score: result.score,
      reasons: result.reasons,
      label: 'guardianStopped',
      at,
    }).catch(() => {})
    // Everyone who protects this person hears that a scam was stopped (no balance or account details).
    void alertFamily('scamStopped', draft.amount, draft.name, family?.guardians.map((g) => g.to) ?? [], me.name).catch(() => {})
    savePayment({ ...draft, at, said })
    void navigate('/pay/stopped', { replace: true })
  }
  const left = waitUntil ? Math.max(0, waitUntil - now) : 0
  const mm = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`

  // Only when there really is a call: a website can't see calls, so it never pretends to.
  const callCard = draft.onCall ? (
    <div className={cn('flex items-center gap-3 rounded-2xl px-4 py-3', step === 'hungUp' ? 'bg-white/10' : 'bg-danger/90')}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
        {step === 'hungUp' ? <PhoneOff size={20} aria-hidden /> : <Phone size={20} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-bold">{draft.caller ? t('guardian.call', { number: draft.caller }) : t('guardian.callUnknown')}</span>
        {draft.caller === CASE.caller ? <span className="truncate text-xs opacity-85">{t('guardian.callInfo', { count: 14 })}</span> : null}
      </span>
      <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-extrabold tracking-wide">
        {step === 'hungUp' ? t('guardian.ended') : t('guardian.hold')}
      </span>
    </div>
  ) : null

  const bubble = (turn: GuardianTurn, i: number) =>
    turn.role === 'guardian' ? (
      <div key={i} className="flex flex-col gap-2">
        {looked[i]?.length ? (
          <ul aria-label={t('agent.checked')} className="m-0 ml-11 flex list-none flex-col gap-1 p-0 text-[13px] text-[#c7d2fe]">
            {looked[i].map((s) => (
              <li key={s.tool} className="flex items-start gap-2">
                <ListChecks size={15} aria-hidden className="mt-0.5 shrink-0 text-[#ffd29a]" />
                {t(`agent.${s.tool}`, { count: s.value ?? 0, value: s.value ?? 0, detail: s.detail ?? '', context: s.value ? undefined : 'none' })}
              </li>
            ))}
          </ul>
        ) : null}
      <div className="flex gap-2.5">
        <span className="bg-brand flex size-9 shrink-0 items-center justify-center rounded-full text-white">
          <Sparkles size={18} aria-hidden />
        </span>
        <div className="flex flex-col gap-1 rounded-2xl rounded-tl-md bg-white/12 px-4 py-3">
          <span className={cn(i === 0 ? 'text-[17px] font-semibold' : 'text-[15px]')}>{turn.text}</span>
          {i === 0 && !english ? <span lang="en" className="text-[13px] opacity-75">Who asked you to send this money, and why?</span> : null}
        </div>
      </div>
      </div>
    ) : (
      <div key={i} className="ml-10 self-end rounded-2xl rounded-tr-md bg-white px-4 py-3 text-[15px] text-ink">
        <span className="block text-[11px] font-extrabold tracking-wide text-ink-muted">{t('guardian.you')}</span>
        {turn.text}
      </div>
    )

  const conversation = (
    <div className="flex flex-col gap-3" aria-live="polite">
      {turns.map(bubble)}
      {step === 'thinking' ? <span className="ml-11 text-sm text-[#c7d2fe]">{t('guardian.thinking')}</span> : null}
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
      {step === 'cleared' ? (
        <div role="status" className="flex flex-col gap-3 rounded-2xl bg-[#34d399]/15 p-4">
          <span className="flex items-center gap-2 font-bold text-[#7ee2b0]">
            <CircleCheck size={18} aria-hidden />
            {t('guardian.cleared')}
          </span>
          <Button variant="safe" onClick={proceed}>
            {t('guardian.continuePay')}
          </Button>
        </div>
      ) : null}
      {step === 'asking' ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          {turns.length === 1 ? (
            <button
              type="button"
              onClick={() => void send(sample)}
              className="cursor-pointer self-start rounded-2xl border border-white/20 bg-white/8 px-3.5 py-2 text-left text-[13px] text-white hover:bg-white/14"
            >
              {sample}
            </button>
          ) : null}
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/8 p-1.5 pl-4">
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              aria-label={t('guardian.answerLabel')}
              placeholder={listening ? t('guardian.listening') : t('guardian.answerLabel')}
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-white outline-none placeholder:text-white/55"
            />
            {canListen() ? (
              <button
                type="button"
                aria-label={t('guardian.speak')}
                aria-pressed={listening}
                onClick={() => void voiceAnswer()}
                className={cn('flex size-10 cursor-pointer items-center justify-center rounded-xl border-0 text-white', listening ? 'bg-danger' : 'bg-white/15')}
              >
                <Mic size={20} aria-hidden />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={t('guardian.readAloud')}
              aria-pressed={voiceOn}
              onClick={() => {
                const last = [...turns].reverse().find((x) => x.role === 'guardian')
                setVoiceOn(true)
                if (last) speak(last.text, lang)
              }}
              className="flex size-10 cursor-pointer items-center justify-center rounded-xl border-0 bg-white/15 text-white"
            >
              <Volume2 size={20} aria-hidden />
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )

  const risk = (
    <StatusHero tone="danger" className="flex shrink-0 flex-col gap-3">
      <div className="flex items-center gap-4">
        <span className="font-display flex size-18 shrink-0 items-center justify-center rounded-full border-[6px] border-white/85 text-[28px] font-extrabold">
          {result.score}
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-extrabold tracking-[0.8px] opacity-90">{t(sure ? 'guardian.redTag' : 'guardian.redTagCheck')}</span>
          <span className="text-lg leading-6 font-extrabold">{t(arrest ? 'guardian.pattern' : sure ? 'guardian.patternOther' : 'guardian.patternUnusual')}</span>
        </div>
      </div>
      <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
        {result.reasons.slice(0, 4).map((r) => (
          <li key={r.key}>{t(`shieldReason.${r.key}`, { defaultValue: t(`payment.reason.${r.key}`) })}</li>
        ))}
      </ul>
      <p className="m-0 rounded-2xl bg-white/14 px-3.5 py-2.5 text-sm font-semibold">{t(arrest ? 'guardian.rule' : 'guardian.ruleOther')}</p>
    </StatusHero>
  )

  const actions = (
    <div className="flex flex-col gap-3">
      <Button size="lg" variant="danger" block icon={<PhoneOff size={20} aria-hidden />} onClick={cancel}>
        {t(draft.onCall ? 'guardian.cut' : 'guardian.cancel')}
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
        <WhyScore result={result} />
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
          <WhyScore result={result} />
          <Card className="text-ink">{actions}</Card>
        </aside>
      </div>
    </div>
  )
}
