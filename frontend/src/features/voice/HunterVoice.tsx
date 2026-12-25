import { ArrowRight, ExternalLink, Mic, SendHorizontal, ShieldAlert, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui'
import { askHunterAi, type Source } from '../../lib/agents'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { hideSecrets, type Notice } from '../../lib/guardrails'
import { CONTACTS } from '../../lib/sample'
import { canListen, listen, speak, stopSpeaking } from '../../lib/voice'
import { useAccount } from '../account/useAccount'
import { findAdvice } from '../protect/knowledge'
import { understand, type Person, type Screen } from './intents'
import { VOICE_EVENT } from './open'

const ROUTE: Record<Screen, string> = {
  balance: '/balance',
  lost: '/recovery',
  scanner: '/scanner',
  history: '/history',
  receive: '/receive',
  scan: '/scan',
  family: '/family',
  report: '/report-scam',
  school: '/school',
  evidence: '/evidence',
}

type State =
  | { step: 'idle' }
  | { step: 'listening' }
  | { step: 'thinking' }
  | { step: 'nothing' }
  | { step: 'pay'; person: Person; amount?: number }
  | { step: 'answer'; text: string; source?: Pick<Source, 'publisher' | 'title' | 'url'> }
  | { step: 'refused'; notice: Notice }

/**
 * Hunter Voice: speak or type what you want. It can fill in a payment, open a screen or answer
 * a safety question from official pages. It can never send money: the Shield Score still runs, and only the
 * person's own fingers can enter the PIN.
 */
export function HunterVoice() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const navigate = useNavigate()
  const account = useAccount()
  const [open, setOpen] = useState(false)
  const [heard, setHeard] = useState('')
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<State>({ step: 'idle' })
  const box = useRef<HTMLDivElement>(null)
  const turn = useRef(0)


  const close = () => {
    turn.current += 1
    stopSpeaking()
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    box.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const go = (to: string, words?: string) => {
    if (words) speak(words, lang)
    setOpen(false)
    void navigate(to)
  }

  const handle = async (said: string) => {
    const mine = ++turn.current
    setHeard(hideSecrets(said))
    setTyped('')
    const paid = account.payments.filter((p) => p.status === 'safe' || p.status === 'warned')
    const people = [...new Map([...CONTACTS, ...paid].map((p) => [p.upi.toLowerCase(), { name: p.name, upi: p.upi }])).values()]
    const intent = understand(said, people)
    if (intent.kind === 'refused') {
      setState({ step: 'refused', notice: intent.notice })
      return speak(t(`notice.${intent.notice}`), lang)
    }
    if (intent.kind === 'open') return go(ROUTE[intent.screen], t(`voice.opened.${intent.screen}`))
    if (intent.kind === 'pay') {
      if (!intent.to) return go('/pay', t('voice.whoToPay'))
      setState({ step: 'pay', person: intent.to, amount: intent.amount })
      return speak(intent.amount ? t('voice.payQuestion', { name: intent.to.name, amount: rupees(intent.amount) }) : t('voice.payNoAmount', { name: intent.to.name }), lang)
    }
    setState({ step: 'thinking' })
    const ai = await askHunterAi(said, lang)
    if (mine !== turn.current) return
    if (ai?.notice && ai.notice !== 'not_found' && ai.notice !== 'secret') {
      setState({ step: 'refused', notice: ai.notice })
      return speak(t(`notice.${ai.notice}`), lang)
    }
    const local = ai?.answer ? null : await findAdvice(said)
    if (mine !== turn.current) return
    const text = ai?.answer?.replace(/\s*\[\d\]/g, '') ?? local?.text ?? t('notice.not_found')
    setState({ step: 'answer', text, source: ai?.sources[0] ?? local ?? undefined })
    // The saved official advice is in English: read it with an English voice.
    speak(text, /[^\x20-\x7e₹’‘“”–\n]/.test(text) ? lang : 'en')
  }

  const start = async () => {
    stopSpeaking()
    const mine = ++turn.current
    setHeard('')
    setState({ step: 'listening' })
    const words = await listen(lang)
    if (mine !== turn.current) return
    if (words) void handle(words)
    else setState({ step: 'nothing' })
  }

  // Opened by the bar on Home (phone) and the button in the menu (laptop).
  const begin = () => {
    setOpen(true)
    setHeard('')
    setState({ step: 'idle' })
    if (canListen()) void start()
  }
  const beginRef = useRef(begin)
  useEffect(() => {
    beginRef.current = begin
  })
  useEffect(() => {
    const onAsk = () => beginRef.current()
    window.addEventListener(VOICE_EVENT, onAsk)
    return () => window.removeEventListener(VOICE_EVENT, onAsk)
  }, [])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (typed.trim()) void handle(typed)
  }

  return (
    <>
      {open ? (
        <div className="fixed inset-0 z-50 flex animate-[hs-rise_0.2s_ease-out_backwards] items-end justify-center bg-[#070d2e]/60 lg:items-center" onClick={close}>
          <div
            ref={box}
            role="dialog"
            aria-modal="true"
            aria-label={t('voice.name')}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-lg flex-col gap-5 overflow-y-auto rounded-t-[28px] bg-white p-6 text-ink outline-none lg:rounded-[28px]"
          >
            <div className="flex items-center gap-3">
              <h2 className="m-0 flex-1 text-xl font-extrabold">{t('voice.name')}</h2>
              <button type="button" aria-label={t('voice.close')} onClick={close} className="flex size-11 cursor-pointer items-center justify-center rounded-xl border-0 bg-surface-soft text-ink">
                <X size={20} aria-hidden />
              </button>
            </div>
            <div aria-live="polite" className="flex flex-col gap-4">
              {heard ? <p className="m-0 rounded-2xl bg-surface-soft px-4 py-3 text-[17px] font-semibold">“{heard}”</p> : null}
              {state.step === 'idle' || state.step === 'nothing' ? (
                <div className="flex flex-col gap-2 text-[15px]">
                  <p className="m-0 font-bold">{t(state.step === 'nothing' ? 'voice.nothing' : 'voice.try')}</p>
                  {(['pay', 'scam', 'lost', 'ask'] as const).map((k) => (
                    <button key={k} type="button" onClick={() => void handle(t(`voice.example.${k}`))} className="cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-left text-[15px] text-ink hover:border-blue-500">
                      “{t(`voice.example.${k}`)}”
                    </button>
                  ))}
                </div>
              ) : null}
              {state.step === 'listening' ? <p className="m-0 text-lg font-bold">{t('guardian.listening')}</p> : null}
              {state.step === 'thinking' ? <p className="m-0 text-[15px] text-ink-muted">{t('ask.thinking')}</p> : null}
              {state.step === 'pay' ? (
                <div className="flex flex-col gap-3">
                  <p className="m-0 text-[17px]">
                    {state.amount
                      ? t('voice.payQuestion', { name: state.person.name, amount: rupees(state.amount) })
                      : t('voice.payNoAmount', { name: state.person.name })}
                  </p>
                  <Button
                    size="lg"
                    block
                    icon={<ArrowRight size={20} aria-hidden />}
                    onClick={() => go(`/pay/amount?to=${encodeURIComponent(state.person.upi)}${state.amount ? `&am=${state.amount}` : ''}`)}
                  >
                    {t('voice.continue')}
                  </Button>
                  <p className="m-0 text-[13px] text-ink-muted">{t('voice.pinNote')}</p>
                </div>
              ) : null}
              {state.step === 'answer' ? (
                <div className="flex flex-col gap-2 text-base leading-7">
                  <p className="m-0">{state.text}</p>
                  {state.source ? (
                    <a href={state.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-blue-600">
                      {state.source.publisher}: {state.source.title}
                      <ExternalLink size={14} aria-hidden className="shrink-0" />
                    </a>
                  ) : null}
                </div>
              ) : null}
              {state.step === 'refused' ? (
                <p className="m-0 flex items-start gap-3 rounded-2xl bg-caution-100 p-4 text-base leading-7 text-caution-700">
                  <ShieldAlert size={22} aria-hidden className="mt-0.5 shrink-0" />
                  <span>{t(`notice.${state.notice}`)}</span>
                </p>
              ) : null}
            </div>
            <form onSubmit={onSubmit} className="flex items-center gap-2 rounded-2xl border border-line p-1.5 pl-4 focus-within:border-blue-500">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-label={t('voice.type')}
                placeholder={t('voice.type')}
                className="min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
              />
              {typed.trim() ? (
                <button type="submit" aria-label={t('ask.send')} className="btn-primary flex size-12 cursor-pointer items-center justify-center rounded-xl border-0">
                  <SendHorizontal size={20} aria-hidden />
                </button>
              ) : canListen() ? (
                <button
                  type="button"
                  aria-label={t('guardian.speak')}
                  aria-pressed={state.step === 'listening'}
                  onClick={() => void start()}
                  className={cn('flex size-12 cursor-pointer items-center justify-center rounded-xl border-0', state.step === 'listening' ? 'bg-danger text-white' : 'bg-[#ffb53c] text-[#160b3a]')}
                >
                  <Mic size={22} aria-hidden />
                </button>
              ) : null}
            </form>
          </div>
        </div>
      ) : null}
    </>
  )
}
