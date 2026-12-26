import { BrainCircuit, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card } from '../../components/ui'
import { cn } from '../../lib/cn'
import { isAndroidApp } from '../../lib/native'
import type { ShieldResult } from '../pay/score'

/** A website can't see calls or screen sharing, so it must not say there is none. The Android app can. */
const HIDDEN_ON_WEB = new Set<string>(['on_call', 'screen_share'])

/** The scores of the rules, the scam model and the unusual-payment model, and what pushed the model each way. */
export function WhyDetails({ result }: { result: ShieldResult }) {
  const { t } = useTranslation()
  if (result.ml === undefined || !result.factors?.length) return null
  const factors = result.factors.filter((f) => f.push > 0 || isAndroidApp() || !HIDDEN_ON_WEB.has(f.signal))
  const most = Math.max(...factors.map((f) => Math.abs(f.push)))
  return (
    <>
      <dl className="m-0 grid grid-cols-3 gap-3 text-center">
        {[
          ['rules', result.rules],
          ['ml', result.ml],
          ['unusual', result.unusual],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse justify-end gap-0.5 rounded-2xl bg-surface-soft px-2 py-3">
            <dt className="text-xs leading-4 text-ink-muted">{t(`why.${k}`)}</dt>
            <dd className="font-display m-0 text-xl font-extrabold">{v ?? '–'}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 text-[13px] leading-5 text-ink-muted">{t('why.how', { rules: result.rules, ml: result.ml })}</p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0" aria-label={t('why.signals')}>
        {factors.map((f) => {
          const up = f.push > 0
          return (
            <li key={f.signal} className="flex flex-col gap-1 text-sm">
              <span className="flex justify-between gap-3">
                <span>{t(`why.signal.${f.signal}`)}</span>
                <span className={cn('shrink-0 font-bold', up ? 'text-danger-600' : 'text-safe-600')}>{t(up ? 'why.up' : 'why.down')}</span>
              </span>
              <span aria-hidden className="grid h-2 grid-cols-2">
                <span className="flex justify-end border-r border-ink-muted/40">
                  {up ? null : <span className="rounded-l-full bg-safe-600" style={{ width: `${(-f.push / most) * 100}%` }} />}
                </span>
                <span className="flex">{up ? <span className="rounded-r-full bg-danger-600" style={{ width: `${(f.push / most) * 100}%` }} /> : null}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/**
 * Explainable AI: opens up the Shield Score. Shows what the rules and the ML model each said, and which
 * signals pushed the model towards "scam" or towards "safe".
 */
export function WhyScore({ result, open: startOpen = false, className }: { result: ShieldResult; open?: boolean; className?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(startOpen)
  if (result.ml === undefined || !result.factors?.length) return null
  return (
    <Card className={cn('flex flex-col gap-4 text-ink', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-left text-base font-extrabold text-ink"
      >
        <BrainCircuit size={20} aria-hidden className="shrink-0 text-blue-600" />
        <span className="flex-1">{t('why.title')}</span>
        <ChevronDown size={18} aria-hidden className={cn('shrink-0 text-ink-muted transition', open && 'rotate-180')} />
      </button>
      {open ? (
        <WhyDetails result={result} />
      ) : null}
    </Card>
  )
}
