import { CircleCheck, Plus, Sparkles, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, PageHeader, StatusHero, Toggle } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { updateSettings, useSettings } from './settings'

/** How often she pays in each hour of the day (0–1), learned from 6 months of payments. */
const HOURS = [0, 0, 0, 0, 0, 0.02, 0.1, 0.25, 0.45, 0.7, 0.85, 0.75, 0.6, 0.5, 0.4, 0.35, 0.5, 0.7, 0.8, 0.6, 0.3, 0.1, 0.04, 0.02]
// The voice check always starts at ₹5,000 at the latest; people can only make it start earlier.
const STEPS = [500, 1000, 2000, 3000, 4000, 5000]
const SPENT_TODAY = 2140

export function SmartLimitsPage() {
  const { t } = useTranslation()
  const saved = useSettings()
  const [checkAbove, setCheckAbove] = useState(Math.min(5000, saved.checkAbove))
  const [nightShift, setNightShift] = useState(saved.nightShift)
  const [trusted, setTrusted] = useState(saved.trusted)
  const [adding, setAdding] = useState('')
  const [done, setDone] = useState(false)
  const index = Math.max(0, STEPS.indexOf(checkAbove))
  // Night shift: nights are normal, so the quiet hours move to the afternoon.
  const hours = nightShift ? HOURS.map((_, h) => HOURS[(h + 12) % 24]) : HOURS
  const changed = checkAbove !== saved.checkAbove || nightShift !== saved.nightShift || trusted.join() !== saved.trusted.join()

  const add = (e: FormEvent) => {
    e.preventDefault()
    const name = adding.trim()
    if (name && !trusted.includes(name)) setTrusted([...trusted, name])
    setAdding('')
    setDone(false)
  }
  const save = () => {
    updateSettings({ checkAbove, nightShift, trusted })
    setDone(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('limits.title')} subtitle={t('limits.subtitle')} backTo="/settings" crumbs={[{ label: t('settings.title'), to: '/settings' }]} />
      <StatusHero tone="night" className="flex flex-col gap-2">
        <span className="flex items-center gap-2 text-xs font-extrabold tracking-[0.6px] text-[#ffd29a]">
          <Sparkles size={16} aria-hidden />
          {t('limits.patternLabel')}
        </span>
        <h2 className="m-0 text-xl font-extrabold">{t('limits.pattern')}</h2>
        <p className="m-0 text-[15px] text-[#c7d2fe]">{t('limits.patternBody')}</p>
      </StatusHero>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card padding="lg" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="check-above" className="font-bold">
              {t('limits.checkAbove')}
            </label>
            <span className="font-money text-[28px] font-semibold">{rupees(checkAbove)}</span>
          </div>
          <input
            id="check-above"
            type="range"
            min={0}
            max={STEPS.length - 1}
            step={1}
            value={index}
            aria-valuetext={rupees(checkAbove)}
            onChange={(e) => {
              setCheckAbove(STEPS[Number(e.target.value)])
              setDone(false)
            }}
            className="w-full accent-blue-600"
          />
          <div className="flex justify-between text-xs text-ink-muted">
            <span>{rupees(STEPS[0])}</span>
            <span>{rupees(STEPS.at(-1) ?? 0)}</span>
          </div>
          <p className="m-0 text-sm text-ink-muted">{t('limits.suggest', { you: rupees(5000) })}</p>
          <div className="mt-2 flex flex-col gap-2 rounded-2xl bg-surface-soft p-4">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-bold">{t('limits.daily')}</span>
              <span className="text-sm text-ink-muted">{t('limits.dailyOf', { spent: rupees(SPENT_TODAY), usual: rupees(saved.dailyUsual) })}</span>
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-white">
              <span className="bg-brand grow-x block h-full rounded-full" style={{ width: `${Math.min(100, (SPENT_TODAY / saved.dailyUsual) * 100)}%` }} />
            </span>
            <span className="text-[13px] text-ink-muted">{t('limits.dailyWhy')}</span>
          </div>
        </Card>
        <Card padding="lg" className="flex flex-col gap-4">
          <h2 className="m-0 text-base font-extrabold">{t('limits.when')}</h2>
          <div className="flex h-28 items-end gap-[3px]" role="img" aria-label={t(nightShift ? 'limits.whenNight' : 'limits.whenDay')}>
            {hours.map((v, h) => (
              <span
                key={h}
                className={cn('flex-1 rounded-t-md', v >= 0.2 ? 'bg-blue-600' : 'bg-caution-100')}
                style={{ height: `${Math.max(8, v * 100)}%`, opacity: v >= 0.2 ? 0.4 + v * 0.6 : 1 }}
              />
            ))}
          </div>
          <div className="flex justify-between text-xs text-ink-muted">
            {['12 am', '6 am', '12 pm', '6 pm', '11 pm'].map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <div className="flex gap-4 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-blue-600" />
              {t('limits.busy')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-caution-100 ring-1 ring-[#ffd9b5]" />
              {t('limits.unusual')}
            </span>
          </div>
          <div className="rounded-2xl border border-line px-4">
            <Toggle
              label={t('limits.nightShift')}
              checked={nightShift}
              onChange={(v) => {
                setNightShift(v)
                setDone(false)
              }}
            />
          </div>
        </Card>
        <Card padding="lg" className="flex flex-col gap-3 lg:col-span-2">
          <h2 className="m-0 text-base font-extrabold">{t('limits.people')}</h2>
          <p className="m-0 text-sm text-ink-muted">{t('limits.peopleSub')}</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {trusted.map((p) => (
              <li key={p} className="inline-flex items-center gap-1 rounded-full border border-line bg-white py-1.5 pr-1.5 pl-3.5 text-sm font-semibold">
                {p}
                <button
                  type="button"
                  aria-label={t('limits.remove', { name: p })}
                  onClick={() => {
                    setTrusted(trusted.filter((x) => x !== p))
                    setDone(false)
                  }}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-ink-muted hover:bg-surface-soft"
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={add} className="flex max-w-md gap-2">
            <input
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              aria-label={t('limits.addLabel')}
              placeholder={t('limits.addLabel')}
              className="h-11 min-w-0 flex-1 rounded-2xl border border-line bg-white px-4 outline-none focus:border-blue-500"
            />
            <Button type="submit" variant="secondary" icon={<Plus size={16} aria-hidden />}>
              {t('limits.add')}
            </Button>
          </form>
        </Card>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={save} disabled={!changed && done} className="min-w-48">
          {t('limits.save')}
        </Button>
        {done ? (
          <span role="status" className="flex items-center gap-2 font-bold text-safe-600">
            <CircleCheck size={18} aria-hidden />
            {t('limits.saved')}
          </span>
        ) : null}
      </div>
    </div>
  )
}
