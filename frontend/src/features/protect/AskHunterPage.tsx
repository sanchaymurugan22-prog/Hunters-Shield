import { BookOpenCheck, ExternalLink, LifeBuoy, Mic, SendHorizontal, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ButtonLink, Card, PageHeader } from '../../components/ui'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { cn } from '../../lib/cn'
import { askHunterAi, type Source } from '../../lib/agents'
import { checkInput, hideSecrets, type Notice } from '../../lib/guardrails'
import { canListen, listen, speak } from '../../lib/voice'
import { findAdvice, useSources } from './knowledge'
import { findTopic, POPULAR, SUGGESTIONS, type GuideTopic } from './guide'

interface Message {
  id: number
  from: 'you' | 'hunter'
  text: string
  topic?: GuideTopic | null
  /** An answer found in official pages (RAG), with links to them. */
  found?: { answer: string; sources: Pick<Source, 'publisher' | 'title' | 'url'>[] }
  /** A guardrail spoke instead of the AI. */
  notice?: Notice
}

/** Chat with Hunter about anything that feels wrong. Answers cite where the advice comes from. */
export function AskHunterPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const [listening, setListening] = useState(false)
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 1, from: 'you', text: t('ask.example') },
    { id: 2, from: 'hunter', text: '', topic: findTopic('olx buyer scan qr to receive') },
  ])
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)
  const sources = useSources()
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages, thinking])

  const ask = (question: string) => {
    const q = question.trim()
    if (!q || thinking) return
    setMessages((m) => [...m, { id: m.length + 1, from: 'you', text: hideSecrets(q) }])
    setDraft('')
    setThinking(true)
    void Promise.all([reply(q), new Promise((r) => setTimeout(r, 500))]).then(([message]) => {
      setMessages((m) => [...m, { id: m.length + 1, from: 'hunter', text: '', ...message }])
      setThinking(false)
    })
  }

  /** Guardrails first, then the server's RAG answer, then the same search on this phone, then the built-in guide. */
  const reply = async (q: string): Promise<Pick<Message, 'topic' | 'found' | 'notice'>> => {
    const topic = findTopic(q)
    const local = checkInput(q)
    if (local === 'distress' || local === 'injection') return { notice: local }
    const ai = await askHunterAi(q, lang)
    const notice = ai?.notice && ai.notice !== 'not_found' ? ai.notice : (local ?? undefined)
    if (ai?.answer && (ai.by === 'ai' || !topic || lang === 'en')) return { topic, notice, found: { answer: ai.answer, sources: ai.sources } }
    if (notice && !ai?.answer) return { notice }
    if (topic) return { topic, notice }
    const advice = await findAdvice(q)
    return advice ? { notice, found: { answer: advice.text, sources: [advice] } } : { notice: notice ?? 'not_found' }
  }

  const voiceQuestion = async () => {
    setListening(true)
    const heard = await listen(lang)
    setListening(false)
    if (heard) ask(heard)
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    ask(draft)
  }

  const answer = ({ topic, found, notice }: Message) => (
    <>
      {notice ? <p className={cn('m-0', found || topic ? 'font-bold text-caution-700' : '')}>{t(`notice.${notice}`)}</p> : null}
      {found ? (
        <>
          <p className="m-0 whitespace-pre-line">{found.answer}</p>
          <ul aria-label={t('ask.official')} className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] leading-5">
            {found.sources.map((s, i) => (
              <li key={s.title + s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 font-semibold text-blue-600">
                  <span>
                    [{i + 1}] {s.publisher}: {s.title}
                  </span>
                  <ExternalLink size={13} aria-hidden className="mt-1 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : topic ? (
        <>
          <p className="m-0 font-bold">{t(`ask.answer.${topic.id}.title`)}</p>
          <p className="m-0 whitespace-pre-line">{t(`ask.answer.${topic.id}.body`)}</p>
          <span className="text-xs text-ink-muted">{t('ask.source', { source: t(`ask.sources.${topic.source}`) })}</span>
        </>
      ) : null}
      {topic?.action ? (
        <Link to={topic.action.to} className="font-bold text-blue-600 no-underline">
          {t(`ask.open.${topic.action.label}`)}
        </Link>
      ) : null}
      {found ? (
        <button type="button" onClick={() => speak(found.answer.replace(/\[\d\]/g, ''), lang)} className="inline-flex cursor-pointer items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[13px] font-semibold text-blue-600">
          <Volume2 size={15} aria-hidden />
          {t('ask.listen')}
        </button>
      ) : null}
    </>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('nav.askHunter')} subtitle={t('ask.status')} backTo="/" actions={<LanguageSwitcher />} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
        <Card padding="none" className="flex min-h-[60dvh] flex-col overflow-hidden">
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5" role="log" aria-live="polite" aria-label={t('ask.conversation')}>
            {messages.map((m) =>
              m.from === 'you' ? (
                <div key={m.id} className="bg-brand max-w-[85%] self-end rounded-2xl rounded-tr-md px-4 py-3 text-[15px] text-white">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className="flex max-w-[90%] gap-2.5">
                  <span className="bg-hero flex size-9 shrink-0 items-center justify-center rounded-full text-white">
                    <Sparkles size={18} aria-hidden />
                  </span>
                  <div className="flex flex-col gap-2 rounded-2xl rounded-tl-md bg-surface-soft px-4 py-3 text-[15px] leading-6">{answer(m)}</div>
                </div>
              ),
            )}
            {thinking ? (
              <span role="status" className="ml-11 text-sm text-ink-muted">
                {t('ask.thinking')}
              </span>
            ) : null}
            <div ref={endRef} />
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-4">
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(t(`ask.suggest.${s}`))}
                  className="cursor-pointer rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap text-ink hover:border-blue-500"
                >
                  {t(`ask.suggest.${s}`)}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-1.5 pl-4 focus-within:border-blue-500">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-label={t('ask.placeholder')}
                placeholder={t('ask.placeholder')}
                className="min-w-0 flex-1 border-0 bg-transparent text-[15px] outline-none"
              />
              {canListen() ? (
                <button
                  type="button"
                  aria-label={t('ask.voice')}
                  aria-pressed={listening}
                  onClick={() => void voiceQuestion()}
                  className={cn('flex size-11 cursor-pointer items-center justify-center rounded-xl border-0', listening ? 'bg-danger text-white' : 'bg-surface-soft text-ink')}
                >
                  <Mic size={20} aria-hidden />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label={t('ask.send')}
                disabled={!draft.trim() || thinking}
                className={cn('btn-primary flex size-11 cursor-pointer items-center justify-center rounded-xl border-0 disabled:opacity-50')}
              >
                <SendHorizontal size={20} aria-hidden />
              </button>
            </form>
          </div>
        </Card>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
              <BookOpenCheck size={18} aria-hidden className="text-blue-600" />
              {t('ask.whereTitle')}
            </h2>
            <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('ask.whereBody')}</p>
            {sources.length ? (
              <p className="m-0 text-sm font-semibold">
                {t('ask.library', { count: sources.length, list: [...new Set(sources.map((s) => s.publisher))].join(', ') })}
              </p>
            ) : null}
          </Card>
          <Card className="flex flex-col gap-1">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('ask.popular')}</h2>
            {POPULAR.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => ask(t(`ask.suggest.${p}`))}
                className="cursor-pointer rounded-xl border-0 bg-transparent px-2 py-2.5 text-left text-sm font-semibold text-blue-600 hover:bg-surface-soft"
              >
                {t(`ask.suggest.${p}`)}
              </button>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
              <LifeBuoy size={18} aria-hidden className="text-danger-600" />
              {t('ask.lostTitle')}
            </h2>
            <p className="m-0 text-sm text-ink-muted">{t('ask.lostBody')}</p>
            <ButtonLink to="/recovery" variant="danger">
              {t('ask.open.recovery')}
            </ButtonLink>
          </Card>
        </aside>
      </div>
    </div>
  )
}
