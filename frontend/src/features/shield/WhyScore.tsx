import { ChevronDown, CircleAlert, CircleCheck, CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card } from '../../components/ui'
import { cn } from '../../lib/cn'
import type { ShieldResult } from '../pay/score'
import { whyLines, type WhyLine } from './why'

/** Few enough to read before paying. The strongest reasons come first. */
const MOST = 4

function Lines({ title, lines, tone }: { title: string; lines: WhyLine[]; tone: 'good' | 'amber' | 'red' }) {
  if (!lines.length) return null
  const Icon = tone === 'good' ? CircleCheck : CircleAlert
  const colour = tone === 'good' ? 'text-safe-600' : tone === 'red' ? 'text-danger-600' : 'text-caution-600'
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="m-0 text-sm font-extrabold">{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label={title}>
        {lines.slice(0, MOST).map((l) => (
          <li key={l.key} className="flex items-start gap-2.5">
            <Icon size={20} aria-hidden className={cn('mt-0.5 shrink-0', colour)} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] leading-[22px] font-semibold">{l.text}</span>
              {l.note ? <span className="text-[13px] leading-[19px] text-ink-muted">{l.note}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Explainable AI in plain words: why this payment got this score, using the facts of this payment. */
export function WhyDetails({ result, heading = true }: { result: ShieldResult; heading?: boolean }) {
  const { t } = useTranslation()
  const { careful, good } = whyLines(t, result)
  const goodList = <Lines key="good" title={t('why.good')} lines={good} tone="good" />
  const carefulList = <Lines key="careful" title={t(result.level === 'red' ? 'why.warning' : 'why.careful')} lines={careful} tone={result.level === 'red' ? 'red' : 'amber'} />
  return (
    <div className="flex flex-col gap-4 text-ink">
      {heading ? <p className="m-0 text-base leading-6 font-extrabold">{t(`why.head.${result.level}`)}</p> : null}
      {result.level === 'green' ? [goodList, carefulList] : [carefulList, goodList]}
      <p className="m-0 rounded-2xl bg-surface-soft px-3.5 py-3 text-[13px] leading-5">{t(`why.end.${result.level}`, { score: result.score })}</p>
    </div>
  )
}

/** The same reasons, closed until the person asks "Why this score?". */
export function WhyScore({ result, open: startOpen = false, className }: { result: ShieldResult; open?: boolean; className?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(startOpen)
  return (
    <Card className={cn('flex flex-col gap-4 text-ink', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-left text-base font-extrabold text-ink"
      >
        <CircleHelp size={20} aria-hidden className="shrink-0 text-blue-600" />
        <span className="flex-1">{t('why.title')}</span>
        <ChevronDown size={18} aria-hidden className={cn('shrink-0 text-ink-muted transition', open && 'rotate-180')} />
      </button>
      {open ? <WhyDetails result={result} /> : null}
    </Card>
  )
}
