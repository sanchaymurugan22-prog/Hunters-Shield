import { CircleCheck, Clock, FileText, House, ListChecks, Mic, Phone, PhoneOff, ShieldAlert, ShieldCheck, ShieldX, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button, Card, StatusHero } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { PAYMENTS } from '../../lib/sample'
import { useSettings } from '../settings/settings'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { alertFamily, SCAM_FROM, useFamily, useReports } from '../account/community'
import { CASE } from '../family/data'
import { DEMO_UID, recordPayment } from '../account/ledger'
import { ScamLabel } from '../shield/ScamLabel'
import { useAccount } from '../account/useAccount'
import { guardianReply, type AgentStep, type GuardianTurn } from '../../lib/agents'
import { checkInput } from '../../lib/guardrails'
import { endCallNow } from '../../lib/native'
import { canListen, listenClosely, speak, stopListening, stopSpeaking, type Heard } from '../../lib/voice'
import { CallGate, type CallKind } from './CallGate'
import { isTalking, useLiveCall } from './call'
import { SCAM_SIGNS } from './score'
import { WhyScore } from '../shield/WhyScore'
import { FULL_CHECK_FROM } from './checks'
import { pinStep, readPayment, savePayment, type PaymentDraft } from './draft'
import { guardianRules, isScamStory, type GuardianVerdict } from './guardianRules'

const FAMILY_PHONE = 'tel:+919876500011'

/** The scam this screen stops in the designs, used when it is opened directly (demo, tests). */
const DEMO: PaymentDraft = {
  upi: 'rbi.safe.acc@ybl',
  name: 'RBI Safe Account',
  amount: 48000,
  result: { score: 94, level: 'red', reasons: PAYMENTS[0].reasons ?? [], good: [], scamSign: true },
  onCall: true,
  caller: CASE.caller,
  check: 'big',
  facts: { reports: 142, timesPaid: 0, usual: 8000 },
}

type Step = 'asking' | 'thinking' | 'cleared' | 'cancelled'

/** After a stopped payment the written complaint (or Home, if that setting is off) opens by itself. */
const NEXT_AFTER = 12_000

/** A long silence or very fast speech can mean pressure. It only earns one more question: it is never proof. */
const soundsPushed = (h: Heard) => h.pause > 6 || h.pace > 4.5

/**
 * Hunter Guardian steps in before the PIN: for every payment of ₹5,000 or more, whoever it goes to, and for any
 * payment with signs of a scam. It opens by itself, speaks, listens, and asks who wants the money and why.
 * Answering by voice is the main way; typing is there for anyone who can't speak.
 * A real reason opens the PIN screen. A scam story cancels the payment and opens the complaint, already written.
 * On a call, the call has to be cut first, so the caller can't hear the check or tell the person what to say.
 * The conversation runs on the Gemini agent when the backend is reachable, and on the same rules in the
 * app when it is not. Guardian speaks its questions aloud and can listen to the answer.
 */
export function GuardianPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const laptop = useIsLaptop()
  const { openComplaint } = useSettings()
  const [draft] = useState(() => {
    const d = readPayment()
    return d?.result && !d.reference && (d.result.level === 'red' || d.check) ? d : DEMO
  })
  const result = draft.result!
  /** A clear scam sign, or only an unusual payment that deserves a question? The words on screen differ. */
  const red = result.level === 'red'
  /** The pretend call of the demo account and the Demo Control Panel. */
  const acted = draft.caller === CASE.caller
  // Being on a call is a reason to ask, not proof: friends call too.
  const onlyCall = !acted && !!draft.onCall && !result.reasons.some((r) => r.key !== 'reportedCall' && SCAM_SIGNS.has(r.key))
  const sure = red && !onlyCall && (result.scamSign ?? true)
  const arrest = sure && result.reasons.some((r) => r.key === 'authorityName' || r.key === 'reportedCall')
  const sample = t(arrest ? 'guardian.sampleAnswer' : 'guardian.sampleShop')
  const [answer, setAnswer] = useState('')
  /** What the agent looked up, by the turn it came before. */
  const [looked, setLooked] = useState<Record<number, AgentStep[]>>({})
  /** The question Guardian opens with. Everyone gets asked from ₹5,000, so a payment to family is asked kindly, not as a suspect. */
  const opening = (lng?: string) =>
    draft.onCall
      ? t('guardian.callQuestion', { lng })
      : sure || !draft.check
      ? t('guardian.question', { lng })
      : draft.check === 'split'
        ? t('guardian.splitQuestion', { lng, sent: rupees(draft.sentToday ?? 0), name: draft.name, amount: rupees(draft.amount) })
        : t('guardian.bigQuestion', { lng, name: draft.name, amount: rupees(draft.amount) })
  // What they already wrote (or said) about the payment is the first answer.
  const [turns, setTurns] = useState<GuardianTurn[]>(() => [
    ...(draft.note
      ? [
          { role: 'guardian' as const, text: t('amount.noteAsk') },
          { role: 'person' as const, text: draft.note },
        ]
      : []),
    { role: 'guardian', text: opening() },
  ])
  const [first] = useState(turns.length - 1)
  const [step, setStep] = useState<Step>('asking')
  const [listening, setListening] = useState(false)
  const [voiceOn, setVoiceOn] = useState(true)
  const voice = useRef(true)
  /** The person started typing: stop taking over with the microphone. */
  const typing = useRef(false)
  /** Voice is the main way to answer. Typing opens when they ask for it, or after we could not hear them twice. */
  const [typeMode, setTypeMode] = useState(false)
  const [unheard, setUnheard] = useState(0)
  const pushed = useRef(false)
  const lang = i18n.resolvedLanguage ?? 'en'
  const family = useFamily()
  const me = useAccount()
  const info = useReports(draft.upi)
  const isDemo = me.uid === DEMO_UID
  const [waitUntil, setWaitUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const english = i18n.resolvedLanguage === 'en'

  // ---------- the call ----------
  const live = useLiveCall()
  /** The pretend call, or a call the person told us about, until it is cut. */
  const [callOver, setCallOver] = useState(!(acted || draft.callTold))
  const talking: CallKind | null = isTalking(live) ? (live.kind as CallKind) : !callOver ? (acted ? 'phone' : 'told') : null
  /** They can't cut the call: the check goes on by typing, and we stay silent so the caller hears nothing. */
  const [typeOnly, setTypeOnly] = useState(false)
  const gate = talking && !typeOnly && step !== 'cancelled' && step !== 'cleared' ? talking : null
  const quiet = useRef(!!talking)
  useEffect(() => {
    quiet.current = !!talking
  }, [talking])
  const wasOnCall = useRef(!!draft.onCall)

  useEffect(() => {
    if (!waitUntil) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waitUntil])

  const alive = useRef(true)
  const answerWith = useRef<(text: string) => void>(() => {})

  const hear = async () => {
    if (!canListen() || typing.current || !alive.current || quiet.current) return
    setListening(true)
    const heard = await listenClosely(lang)
    if (!alive.current) return
    setListening(false)
    if (!heard) {
      // Not a real try if they stopped it to type, or a call came in.
      if (!typing.current && !quiet.current) setUnheard((n) => n + 1)
      return
    }
    setUnheard(0)
    if (soundsPushed(heard)) pushed.current = true
    answerWith.current(heard.text)
  }

  /** Speaks, then listens for the answer, like a person would. */
  const say = (text: string, thenListen = false) => {
    if (voice.current && !quiet.current) void speak(text, lang).then(() => (thenListen && voice.current ? hear() : undefined))
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stopSpeaking()
      stopListening()
    }
  }, [])

  // The assistant starts by itself: it asks aloud, then listens. On a call it waits, silent, until the call is cut:
  // the caller must not hear it, and during a call the phone gives us no microphone. Anyone who can't speak can type.
  useEffect(() => {
    if (talking) {
      wasOnCall.current = true
      stopSpeaking()
      stopListening()
      return
    }
    if (step !== 'asking') return
    const last = turns[turns.length - 1]
    let ask = last.text
    // The call came during the check: ask about that call.
    if (wasOnCall.current && !draft.onCall && !turns.some((x) => x.text === t('guardian.callQuestion'))) {
      ask = t('guardian.callQuestion')
      setTurns((all) => [...all, { role: 'guardian', text: ask }])
    }
    const timer = setTimeout(() => say(ask, true), 500)
    return () => clearTimeout(timer)
    // Only when a call starts or ends, and once when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talking])

  /** Saves the stopped payment (no money moves) and tells the family. */
  const stopPayment = (talk: GuardianTurn[]) => {
    // In the Android app this ends the scammer's call; on the website the person hangs up.
    void endCallNow()
    const at = new Date().toISOString()
    // The stopped payment goes in the history; if it can't be saved, the person is still protected.
    void recordPayment({
      name: draft.name,
      upi: draft.upi,
      amount: draft.amount,
      status: 'stopped',
      score: result.score,
      reasons: result.reasons,
      label: 'guardianStopped',
      note: draft.note,
      at,
    }).catch(() => {})
    // Everyone who protects this person hears that a scam was stopped (no balance or account details).
    void alertFamily('scamStopped', draft.amount, draft.name, family?.guardians.map((g) => g.to) ?? [], me.name).catch(() => {})
    // Only ordinary answers go into the complaint: never a PIN, an OTP or something said in distress.
    const said = talk.filter((x) => x.role === 'person' && checkInput(x.text) === null).map((x) => x.text)
    savePayment({ ...draft, at, said, cleared: false })
  }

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
    // Reported by enough people: whatever the reason sounds like, this one is a scam.
    const known = Math.max(info.count, draft.facts?.reports ?? 0) >= SCAM_FROM
    const ai = known ? null : await guardianReply({
      amount: draft.amount,
      payee: draft.name,
      score: result.score,
      reasons: result.reasons.map((r) => r.key),
      conversation,
      language: lang,
      reports: Math.max(info.count, draft.facts?.reports ?? 0),
      times_paid: draft.facts?.timesPaid,
      usual_amount: draft.facts?.usual,
      unusual: result.unusual,
    })
    const notice = ai?.notice ?? local
    let verdict: GuardianVerdict = known ? 'scam' : (ai?.verdict ?? guardianRules(answers, result.score))
    // Asked only because of the amount, twice answered, and nothing worrying was said: let them pay.
    const own = conversation.length - first
    if (!red && verdict === 'ask' && !notice && own >= (!ai || ai.by === 'rules' ? 4 : 6) && !isScamStory(answers.join('. '))) verdict = 'safe'
    // A secret or a trick in the answer never clears a payment.
    if (notice && verdict === 'safe') verdict = 'ask'
    // How it was said is only a small hint: one more calm question, once.
    const hint = verdict === 'safe' && pushed.current
    if (hint) {
      verdict = 'ask'
      pushed.current = false
    }
    if (ai?.steps.length) setLooked((l) => ({ ...l, [conversation.length]: ai.steps }))
    const reply =
      notice && notice !== 'not_found' && !(notice === 'secret' && ai?.by === 'ai') && verdict !== 'scam'
        ? t(`notice.${notice}`)
        : hint
          ? t('guardian.calmQuestion')
          : known
            ? t('guardian.knownScam', { people: Math.max(info.count, draft.facts?.reports ?? 0).toLocaleString('en-IN') })
            : ai?.reply ?? t(verdict === 'scam' ? 'guardian.replyNoCall' : verdict === 'safe' ? 'guardian.clearReply' : 'guardian.askMore')
    setTurns([...conversation, { role: 'guardian', text: reply }])
    say(reply, verdict === 'ask')
    if (verdict === 'scam') {
      stopPayment(conversation)
      return setStep('cancelled')
    }
    setStep(verdict === 'safe' ? 'cleared' : 'asking')
  }
  useEffect(() => {
    answerWith.current = (text) => void send(text)
  })

  // Keep the newest answer, or the result, on screen.
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (turns.length > first + 1) end.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [turns.length, step, first])
  // On a small phone the microphone can sit below the fold: show it when it starts to listen.
  useEffect(() => {
    if (listening) end.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [listening])

  const byVoice = canListen() && !typeMode && !talking && unheard < 2
  const typeInstead = () => {
    typing.current = true
    setTypeMode(true)
    stopSpeaking()
    stopListening()
  }
  const voiceAnswer = () => {
    typing.current = false
    setTypeMode(false)
    if (unheard > 1) setUnheard(0)
    stopSpeaking()
    if (listening) return stopListening()
    void hear()
  }

  const proceed = () => {
    savePayment({ ...draft, cleared: true, callOk: !!talking })
    void navigate(pinStep(draft), { replace: true })
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(answer)
  }
  const cancel = () => {
    // They changed their mind about an ordinary payment: nothing to report.
    if (!red) {
      if (talking) void endCallNow()
      return void navigate('/', { replace: true })
    }
    stopPayment(turns)
    void navigate('/pay/stopped', { replace: true })
  }
  useEffect(() => {
    if (step !== 'cancelled') return
    const timer = setTimeout(() => void navigate(openComplaint ? '/recovery/complaint' : '/', { replace: true }), NEXT_AFTER)
    return () => clearTimeout(timer)
  }, [step, navigate, openComplaint])
  const wasOver = !!draft.onCall && !talking && step !== 'cancelled'
  const left = waitUntil ? Math.max(0, waitUntil - now) : 0
  const mm = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`

  // Only while there really is a call (or the demo's pretend one).
  const callCard = talking ? (
    <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-danger px-4 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
        <Phone size={20} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-bold">{draft.caller ? t('guardian.call', { number: draft.caller }) : t('guardian.callUnknown')}</span>
        <span className="truncate text-xs opacity-85">{acted ? t('guardian.callInfo', { count: 14 }) : t('onCall.dontRead')}</span>
      </span>
    </div>
  ) : wasOver ? (
    <p role="status" className="m-0 flex shrink-0 items-center gap-2 self-start rounded-full bg-[#34d399]/20 px-4 py-2 text-sm font-bold text-[#7ee2b0]">
      <PhoneOff size={16} aria-hidden />
      {t('onCall.ended')}
    </p>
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
          <span className={cn(i === first ? 'text-[17px] font-semibold' : 'text-[15px]')}>{turn.text}</span>
          {i === first && !english ? <span lang="en" className="text-[13px] opacity-75">{opening('en')}</span> : null}
        </div>
      </div>
      </div>
    ) : (
      <div key={i} className="ml-10 self-end rounded-2xl rounded-tr-md bg-white px-4 py-3 text-[15px] text-ink">
        <span className="block text-[11px] font-extrabold tracking-wide text-ink-muted">{t('guardian.you')}</span>
        {turn.text}
      </div>
    )

  const readAloud = (
    <button
      type="button"
      aria-label={t('guardian.readAloud')}
      aria-pressed={voiceOn}
      onClick={() => {
        voice.current = !voiceOn
        setVoiceOn(!voiceOn)
        if (voiceOn) return stopSpeaking()
        const last = [...turns].reverse().find((x) => x.role === 'guardian')
        if (last) say(last.text)
      }}
      className="flex size-10 cursor-pointer items-center justify-center rounded-xl border-0 bg-white/15 text-white"
    >
      {voiceOn ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
    </button>
  )

  const conversation = (
    <div className="flex flex-col gap-3" aria-live="polite">
      {turns.map(bubble)}
      {step === 'thinking' ? <span className="ml-11 text-sm text-[#c7d2fe]">{t('guardian.thinking')}</span> : null}
      {step === 'cleared' ? (
        <div role="status" className="flex flex-col gap-3 rounded-2xl bg-[#34d399]/15 p-4">
          <span className="flex items-center gap-2 font-bold text-[#7ee2b0]">
            <CircleCheck size={18} aria-hidden className="shrink-0" />
            {t('guardian.cleared')}
          </span>
          <Button variant="safe" onClick={proceed}>
            {t('guardian.continuePay')}
          </Button>
        </div>
      ) : null}
      {step === 'cancelled' ? (
        <div role="status" className="flex flex-col gap-3 rounded-2xl bg-white p-5 text-ink">
          <span className="flex items-center gap-2.5 text-lg font-extrabold text-danger-600">
            <ShieldX size={24} aria-hidden />
            {t('guardian.cancelled')}
          </span>
          <p className="m-0 text-[15px] leading-[22px]">{t('guardian.cancelledBody', { amount: rupees(draft.amount) })} {openComplaint ? t('guardian.thenComplaint') : null}</p>
          <Button size="lg" block icon={<FileText size={18} aria-hidden />} onClick={() => void navigate('/recovery/complaint', { replace: true })}>
            {t('guardian.seeComplaint')}
          </Button>
          <Button variant="secondary" block icon={<House size={18} aria-hidden />} onClick={() => void navigate('/', { replace: true })}>
            {t('guardian.goHome')}
          </Button>
          <Button variant="ghost" block onClick={() => void navigate('/pay/stopped', { replace: true })}>
            {t('guardian.seeWhy')}
          </Button>
        </div>
      ) : null}
      {step === 'asking' ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          {isDemo && red && turns.length === first + 1 ? (
            <button
              type="button"
              onClick={() => void send(sample)}
              className="cursor-pointer self-start rounded-2xl border border-white/20 bg-white/8 px-3.5 py-2 text-left text-[13px] text-white hover:bg-white/14"
            >
              {sample}
            </button>
          ) : null}
          {byVoice ? (
            <div className="flex flex-col items-center gap-3 rounded-[24px] border border-white/15 bg-white/8 px-4 pt-6 pb-4 text-center">
              <button
                type="button"
                aria-label={t('guardian.speak')}
                aria-pressed={listening}
                onClick={voiceAnswer}
                className={cn(
                  'press flex size-24 cursor-pointer items-center justify-center rounded-full border-0 text-white shadow-[0_0_0_10px_rgb(255_255_255/0.08)] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white',
                  listening ? 'gap-1.5 bg-danger' : 'bg-brand',
                )}
              >
                {listening ? [14, 28, 20, 32, 16].map((h, n) => <span key={n} aria-hidden className="voice-bar" style={{ height: h, animationDelay: `${n * -170}ms` }} />) : <Mic size={42} aria-hidden />}
              </button>
              <span role="status" className="mt-1 text-base font-bold">
                {t(listening ? 'guardian.listeningNow' : unheard ? 'guardian.didntHear' : 'guardian.tapSpeak')}
              </span>
              <div className="flex w-full items-center justify-between gap-3">
                <button type="button" onClick={typeInstead} className="min-h-11 cursor-pointer border-0 bg-transparent px-1 text-left text-[13px] font-semibold text-[#c7d2fe] underline underline-offset-4">
                  {t('guardian.typeInstead')}
                </button>
                {readAloud}
              </div>
            </div>
          ) : (
            <>
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/8 p-1.5 pl-4">
            <input
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value)
                typing.current = true
                stopListening()
              }}
              aria-label={t('guardian.answerLabel')}
              placeholder={listening ? t('guardian.listening') : t('guardian.answerLabel')}
              autoFocus={typeMode}
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-white outline-none placeholder:text-white/55"
            />
            {canListen() && !talking ? (
              <button
                type="button"
                aria-label={t('guardian.speak')}
                aria-pressed={listening}
                onClick={voiceAnswer}
                className={cn('flex size-10 cursor-pointer items-center justify-center rounded-xl border-0 text-white', listening ? 'bg-danger' : 'bg-white/15')}
              >
                <Mic size={20} aria-hidden />
              </button>
            ) : null}
            {readAloud}
          </div>
          <span className="px-1 text-[13px] text-[#c7d2fe]" role={listening ? 'status' : undefined}>
            {t(listening ? 'guardian.listeningNow' : canListen() && !talking ? 'guardian.speakOrType' : 'guardian.typeOnly')}
          </span>
            </>
          )}
        </form>
      ) : null}
      <div ref={end} />
    </div>
  )

  const gateCard = gate ? (
    <CallGate
      kind={gate}
      onCut={async () => {
        if (acted) {
          setCallOver(true)
          return true
        }
        return endCallNow()
      }}
      onOver={() => setCallOver(true)}
      onType={() => setTypeOnly(true)}
      onCancel={cancel}
    />
  ) : null

  const risk = !red ? (
    <section className="flex shrink-0 flex-col gap-2 rounded-[24px] border border-white/12 bg-white/8 p-5">
      <span className="flex items-center gap-2 font-extrabold">
        <ShieldCheck size={20} aria-hidden className="shrink-0 text-[#7ee2b0]" />
        {t(draft.onCall ? 'onCall.tag' : draft.check === 'light' ? 'guardian.noteTag' : 'guardian.everyone', { amount: rupees(FULL_CHECK_FROM) })}
      </span>
      <p className="m-0 text-sm leading-[21px] text-[#c7d2fe]">{t(draft.onCall ? 'onCall.tagBody' : 'guardian.everyoneBody')}</p>
      <p className="m-0 rounded-2xl bg-white/10 px-3.5 py-2.5 text-sm font-semibold">{t('guardian.ruleOther')}</p>
    </section>
  ) : (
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
      <Button size="lg" variant={red ? 'danger' : 'secondary'} block icon={talking === 'phone' ? <PhoneOff size={20} aria-hidden /> : <X size={20} aria-hidden />} onClick={cancel}>
        {t(talking === 'phone' ? 'guardian.cut' : 'guardian.cancel')}
      </Button>
      {isDemo ? <a href={FAMILY_PHONE} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white text-base font-bold text-ink no-underline">
        <Phone size={20} aria-hidden />
        {t('guardian.callFamily', { name: 'Arjun' })}
      </a> : null}
      {!red ? null : waitUntil ? (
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
        <ScamLabel info={info} className="shrink-0" />
        {gateCard ?? conversation}
        {step === 'cancelled' || gate ? null : (
          <>
            {risk}
            {red ? <WhyScore result={result} /> : null}
            <Card className="text-ink">{actions}</Card>
          </>
        )}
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
            {gateCard ?? conversation}
          </section>
        </div>
        <aside className="flex flex-col gap-4">
          {callCard}
          <ScamLabel info={info} />
          {risk}
          {red ? <WhyScore result={result} /> : null}
          {step === 'cancelled' || gate ? null : <Card className="text-ink">{actions}</Card>}
        </aside>
      </div>
    </div>
  )
}
