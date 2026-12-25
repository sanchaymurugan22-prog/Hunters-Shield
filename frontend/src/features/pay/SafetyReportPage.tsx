import { Download, ShieldX, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button, Card, PageHeader, Segmented } from '../../components/ui'
import { cn } from '../../lib/cn'
import { localeFor, rupees } from '../../lib/format'
import { MONTHLY, PAY_PATTERN, REPORT, SPENDING } from '../../lib/sample'
import { useIsLaptop } from '../../lib/useMediaQuery'

type Period = keyof typeof REPORT

function Ring({ safe, warned, stopped }: { safe: number; warned: number; stopped: number }) {
  const { t } = useTranslation()
  const total = safe + warned + stopped
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0
  const parts = [
    { v: safe, color: '#12A150' },
    { v: warned, color: '#F2600C' },
    { v: stopped, color: '#DC2626' },
  ]
  return (
    <span className="relative size-35 shrink-0">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={t('home.snapshotLabel', { safe, warned, stopped })}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#EEF1F6" strokeWidth="18" />
        {parts.map((p, i) => {
          const len = (p.v / total) * c
          const el = (
            <circle key={i} className="draw" cx="70" cy="70" r={r} fill="none" stroke={p.color} strokeWidth="18" strokeDasharray={`${Math.max(len - 2, 1)} ${c}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
          )
          offset += len
          return el
        })}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[26px] font-extrabold">{total}</span>
        <span className="text-xs text-ink-muted">{t('home.payments')}</span>
      </span>
    </span>
  )
}

function MonthlyBars() {
  const { t, i18n } = useTranslation()
  const lang = localeFor(i18n.resolvedLanguage ?? 'en')
  const max = Math.max(...MONTHLY.map((m) => m.paid + m.blocked))
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="m-0 text-base font-extrabold">{t('report.monthly')}</h2>
      <div className="flex h-44 items-end gap-3" role="img" aria-label={t('report.monthlyLabel')}>
        {MONTHLY.map((m) => (
          <div key={m.month} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="grow-y flex w-full max-w-11 flex-col justify-end overflow-hidden rounded-lg" style={{ height: `${((m.paid + m.blocked) / max) * 150}px` }}>
              {m.blocked ? <span className="bg-danger block" style={{ flexGrow: m.blocked }} /> : null}
              <span className="bg-brand block" style={{ flexGrow: m.paid }} />
            </div>
            <span className="text-xs text-ink-muted">{new Date(`${m.month}-01`).toLocaleDateString(lang, { month: 'short' })}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-4 text-[13px]">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="bg-brand size-2.5 rounded-[3px]" /> {t('report.paid')}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="bg-danger size-2.5 rounded-[3px]" /> {t('report.blocked')}
        </span>
      </div>
    </Card>
  )
}

function SafetyLevel() {
  const { t } = useTranslation()
  const w = 280
  const h = 80
  const pts = MONTHLY.map((m, i) => [10 + (i * (w - 20)) / (MONTHLY.length - 1), h - 10 - ((m.level - 60) / 40) * (h - 20)] as const)
  const last = MONTHLY.at(-1)!.level
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="m-0 text-base font-extrabold">{t('report.level')}</h2>
      <div className="flex items-center gap-4">
        <span className="font-display text-5xl font-extrabold text-safe-600">{last}</span>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-20 flex-1" role="img" aria-label={t('report.levelLabel', { from: MONTHLY[0].level, to: last })}>
          <defs>
            <linearGradient id="hs-level" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#12A150" stopOpacity="0.3" />
              <stop offset="1" stopColor="#12A150" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M${pts.map((p) => p.join(' ')).join(' L')} L${pts.at(-1)![0]} ${h} L${pts[0][0]} ${h}Z`} fill="url(#hs-level)" />
          <path d={`M${pts.map((p) => p.join(' ')).join(' L')}`} fill="none" stroke="#12A150" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 5 : 3} fill="#fff" stroke="#12A150" strokeWidth="2" />
          ))}
        </svg>
      </div>
      <p className="m-0 text-[13px] text-ink-muted">{t('report.levelBody', { from: MONTHLY[0].level })}</p>
    </Card>
  )
}

function Spending() {
  const { t } = useTranslation()
  const total = SPENDING.reduce((s, x) => s + x.amount, 0)
  const colours = ['bg-brand', 'bg-[linear-gradient(135deg,#ffab45,#f2600c)]', 'bg-[linear-gradient(135deg,#0ea5e9,#1d4ed8)]', 'bg-[#c5ccda]']
  return (
    <Card className="flex flex-col gap-3.5">
      <h2 className="m-0 text-base font-extrabold">{t('report.where')}</h2>
      {SPENDING.map((s, i) => {
        const pct = Math.round((s.amount / total) * 100)
        return (
          <div key={s.key} className="flex flex-col gap-1.5">
            <span className="flex justify-between text-sm">
              <span className="font-semibold">{t(`report.spend.${s.key}`)}</span>
              <span className="text-ink-muted">
                {rupees(s.amount)} · {pct}%
              </span>
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-surface-soft">
              <span className={cn('grow-x block h-full rounded-full', colours[i])} style={{ width: `${pct}%` }} />
            </span>
          </div>
        )
      })}
    </Card>
  )
}

function PayPattern() {
  const { t } = useTranslation()
  const slots = ['12a', '3a', '6a', '9a', '12p', '3p', '6p', '9p']
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="m-0 text-base font-extrabold">{t('report.when')}</h2>
      <div className="grid grid-cols-[80px_repeat(8,minmax(0,1fr))] gap-1.5 text-xs text-ink-muted" role="img" aria-label={t('report.whenLabel')}>
        <span />
        {slots.map((s) => (
          <span key={s} className="text-center">
            {s}
          </span>
        ))}
        {(['weekdays', 'weekends'] as const).map((row) => (
          <div key={row} className="contents">
            <span className="self-center">{t(`report.${row}`)}</span>
            {PAY_PATTERN[row].map((v, i) => (
              <span key={i} className="h-8 rounded-lg" style={{ background: `rgb(82 53 228 / ${0.06 + v * 0.8})` }} />
            ))}
          </div>
        ))}
      </div>
      <p className="m-0 text-[13px] text-ink-muted">{t('report.whenBody')}</p>
    </Card>
  )
}

export function SafetyReportPage() {
  const { t } = useTranslation()
  const laptop = useIsLaptop()
  const [period, setPeriod] = useState<Period>('month')
  const r = REPORT[period]
  const stats = [
    { key: 'checked', value: String(r.checked), tone: '' },
    { key: 'stopped', value: String(r.stopped), tone: 'text-danger-600' },
    { key: 'saved', value: rupees(r.saved), tone: 'text-safe-600 font-money font-semibold' },
    { key: 'falseAlarms', value: String(r.falseAlarms), tone: '' },
  ]
  const listen = () => {
    if (!('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(t('report.spoken', { checked: r.checked, stopped: r.stopped, saved: r.saved.toLocaleString('en-IN') }))
    u.lang = 'en-IN'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('report.title')}
        subtitle={laptop ? t('report.subtitle') : undefined}
        actions={
          laptop ? (
            <Button variant="secondary" icon={<Download size={18} aria-hidden />} onClick={() => window.print()}>
              {t('report.pdf')}
            </Button>
          ) : undefined
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[280px] flex-1 lg:max-w-sm">
          <Segmented
            label={t('report.period')}
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'week', label: t('report.week') },
              { value: 'month', label: t('report.month') },
              { value: 'half', label: t('report.half') },
            ]}
          />
        </div>
        <Button variant="ghost" icon={<Volume2 size={18} aria-hidden />} onClick={listen}>
          {t('report.listen')}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.key} className="flex flex-col gap-1">
            <span className="text-[13px] text-ink-muted">{t(`report.stat.${s.key}`)}</span>
            <span className={cn('font-display text-[28px] leading-9 font-extrabold', s.tone)}>{s.value}</span>
            {laptop ? <span className="text-xs text-ink-muted">{t(`report.statNote.${s.key}`)}</span> : null}
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="m-0 text-base font-extrabold">{t('report.byColour')}</h2>
          <div className="flex flex-wrap items-center gap-6">
            <Ring safe={r.safe} warned={r.warned} stopped={r.stopped} />
            <div className="flex flex-1 flex-col gap-3 text-sm">
              {(
                [
                  ['safe', r.safe, 'bg-safe'],
                  ['warned', r.warned, 'bg-caution'],
                  ['stopped', r.stopped, 'bg-danger'],
                ] as const
              ).map(([k, v, bg]) => (
                <span key={k} className="flex items-center gap-2.5">
                  <span aria-hidden className={cn('size-2.5 rounded-[3px]', bg)} />
                  <span className="flex-1">{t(`report.colour.${k}`)}</span>
                  <strong>{v}</strong>
                </span>
              ))}
            </div>
          </div>
        </Card>
        <MonthlyBars />
        <SafetyLevel />
        <Spending />
        {laptop ? <PayPattern /> : null}
        <Card className="flex flex-col gap-3">
          <h2 className="m-0 text-base font-extrabold">{t('report.stoppedList')}</h2>
          <Link to="/history/p-1042" className="flex items-center gap-3 rounded-2xl bg-danger-100 p-3.5 text-ink no-underline">
            <span className="bg-danger flex size-10 shrink-0 items-center justify-center rounded-full text-white">
              <ShieldX size={20} aria-hidden />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">{t('report.stoppedItem')}</span>
              <span className="text-[13px] text-ink-muted">{t('report.stoppedItemDetail', { amount: rupees(48000) })}</span>
            </span>
          </Link>
        </Card>
      </div>
    </div>
  )
}
