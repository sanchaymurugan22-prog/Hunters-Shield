import { BookOpen, ChevronDown, CircleCheck, CircleX, Flame, Medal, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Card, HeroCard, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { speak } from './scanStore'

/** Today's five "scam or safe?" cards. The answer and why are in the translation files. */
const CHALLENGE = [
  { id: 'kycSms', answer: 'scam' },
  { id: 'bankAlert', answer: 'safe' },
  { id: 'electricity', answer: 'scam' },
  { id: 'parcel', answer: 'scam' },
  { id: 'salary', answer: 'safe' },
] as const

const LESSONS = [
  { id: 'digitalArrest', state: 'done' },
  { id: 'qrTricks', state: 'done' },
  { id: 'kyc', state: 'progress' },
  { id: 'jobs', state: 'new' },
  { id: 'voiceClone', state: 'new' },
  { id: 'olx', state: 'new' },
] as const

type Answer = 'scam' | 'safe'

/** Two minutes a day of practice spotting scams, with a streak to keep up. */
export function ScamSchoolPage() {
  const { t } = useTranslation()
  const [index, setIndex] = useState(2)
  const [picked, setPicked] = useState<Answer | null>(null)
  const [score, setScore] = useState(2)
  const [open, setOpen] = useState<string | null>(null)
  const card = CHALLENGE[index]
  const finished = index >= CHALLENGE.length
  const right = picked === card?.answer

  const choose = (a: Answer) => {
    if (picked) return
    setPicked(a)
    if (a === card.answer) setScore((s) => s + 1)
  }
  const next = () => {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('nav.scamSchool')} subtitle={t('school.subtitle')} backTo="/" />
      <div className="grid grid-cols-2 gap-4 lg:max-w-md">
        <Card className="flex items-center gap-3">
          <Medal size={28} aria-hidden className="text-gold-400" />
          <span className="flex flex-col">
            <span className="text-[13px] text-ink-muted">{t('school.level')}</span>
            <span className="font-extrabold">{t('school.levelValue')}</span>
          </span>
        </Card>
        <Card className="flex items-center gap-3">
          <Flame size={28} aria-hidden className="text-saffron-500" />
          <span className="flex flex-col">
            <span className="text-[13px] text-ink-muted">{t('school.streak')}</span>
            <span className="font-extrabold">{t('school.days', { count: 6 })}</span>
          </span>
        </Card>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <HeroCard className="flex flex-col gap-4 self-start">
          {finished ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
              <Medal size={48} aria-hidden className="text-gold-400" />
              <h2 className="m-0 text-2xl font-extrabold">{t('school.finished', { score, total: CHALLENGE.length })}</h2>
              <p className="m-0 text-[#c7d2fe]">{t('school.finishedBody')}</p>
            </div>
          ) : (
            <>
              <span className="text-xs font-extrabold tracking-[0.8px] text-[#ffd29a]">{t('school.challenge', { n: index + 1, total: CHALLENGE.length })}</span>
              <h2 className="m-0 text-2xl font-extrabold">{t('school.question')}</h2>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <span className="text-xs font-bold text-[#a9b3d6]">{t(`school.card.${card.id}.from`)}</span>
                <p className="m-0 mt-1.5 text-[15px] leading-6">{t(`school.card.${card.id}.text`)}</p>
              </div>
              {picked ? (
                <div role="status" className={cn('flex flex-col gap-2 rounded-2xl p-4', right ? 'bg-[rgb(27_191_103/0.25)]' : 'bg-[rgb(240_80_74/0.3)]')}>
                  <span className="flex items-center gap-2 font-extrabold">
                    {right ? <CircleCheck size={20} aria-hidden /> : <CircleX size={20} aria-hidden />}
                    {right ? t('school.right') : t('school.wrong', { answer: t(`school.${card.answer}`) })}
                  </span>
                  <p className="m-0 text-sm text-[#e6eaff]">{t(`school.card.${card.id}.why`)}</p>
                  <Button variant="secondary" onClick={next} className="mt-1 self-start">
                    {index + 1 < CHALLENGE.length ? t('school.next') : t('school.finish')}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button size="lg" variant="danger" onClick={() => choose('scam')}>
                    {t('school.scam')}
                  </Button>
                  <Button size="lg" variant="safe" onClick={() => choose('safe')}>
                    {t('school.safe')}
                  </Button>
                </div>
              )}
              <button
                type="button"
                onClick={() => speak(t(`school.card.${card.id}.text`))}
                className="inline-flex cursor-pointer items-center gap-2 self-start border-0 bg-transparent p-0 text-sm font-bold text-[#c7d2fe] hover:text-white"
              >
                <Volume2 size={16} aria-hidden />
                {t('school.readIt')}
              </button>
            </>
          )}
        </HeroCard>
        <Card className="flex flex-col gap-1">
          <h2 className="m-0 mb-2 text-base font-extrabold">{t('school.lessons')}</h2>
          {LESSONS.map((l) => (
            <div key={l.id} className="border-b border-line last:border-0">
              <button
                type="button"
                aria-expanded={open === l.id}
                onClick={() => setOpen(open === l.id ? null : l.id)}
                className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent py-3 text-left"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                  <BookOpen size={18} aria-hidden />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px] font-bold text-ink">{t(`school.lesson.${l.id}.title`)}</span>
                  <span className="text-[13px] text-ink-muted">{t(`school.lesson.${l.id}.sub`)}</span>
                </span>
                <Badge tone={l.state === 'done' ? 'safe' : l.state === 'progress' ? 'info' : 'neutral'}>{t(`school.state.${l.state}`)}</Badge>
                <ChevronDown size={18} aria-hidden className={cn('text-ink-muted transition', open === l.id && 'rotate-180')} />
              </button>
              {open === l.id ? <p className="m-0 pb-4 pl-13 text-sm leading-[22px] text-ink-muted">{t(`school.lesson.${l.id}.body`)}</p> : null}
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
