import { CircleCheck, Copy, Snowflake } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Card, type BadgeTone } from '../../components/ui'
import { useScamList } from '../account/community'
import { cn } from '../../lib/cn'
import { GuardrailPanel } from './GuardrailPanel'
import { ScamNetwork } from './ScamNetwork'

const SECTIONS = ['live', 'map', 'network', 'guardrails', 'trends', 'audit'] as const

const FLAGGED = [
  { time: '11:40', what: '₹48,000 → new receiver', why: 'arrest', score: 94, action: 'blocked' },
  { time: '11:38', what: '₹9,999 × 3 → same account', why: 'split', score: 88, action: 'blocked' },
  { time: '11:36', what: '₹900 at 11:40 pm, new shop', why: 'qr', score: 46, action: 'asked' },
  { time: '11:31', what: '₹22,000 after SIM change', why: 'sim', score: 81, action: 'family' },
] as const

const INCOMING = [
  { what: '₹15,000 → 2-day-old UPI ID', why: 'newId', score: 77, action: 'blocked' },
  { what: '₹4,999 × 4 → same account', why: 'split', score: 85, action: 'blocked' },
  { what: '₹2,300 to "customer care"', why: 'care', score: 58, action: 'asked' },
] as const

const ACTION_TONE: Record<string, BadgeTone> = { blocked: 'danger', asked: 'caution', family: 'info' }
const WEEK = [22, 31, 27, 38, 35, 29, 37]
const SHARE = [
  { key: 'arrest', pct: 34, color: 'bg-danger-600' },
  { key: 'kyc', pct: 21, color: 'bg-caution-600' },
  { key: 'qr', pct: 14, color: 'bg-purple-600' },
  { key: 'other', pct: 31, color: 'bg-blue-600' },
]

/** The bank's view of Hunter Engine: live risky payments, mule networks, trends and the audit trail. */
export function BankControlPage() {
  const { t } = useTranslation()
  const [rows, setRows] = useState<{ time: string; what: string; why: string; score: number; action: string }[]>([...FLAGGED])
  const [checked, setChecked] = useState(124816)
  const [frozen, setFrozen] = useState(false)
  const [copied, setCopied] = useState(false)
  const shared = useScamList(5)

  // A gentle stand-in for the Firestore stream (step 22): a new payment checked every second, a flag now and then.
  useEffect(() => {
    let n = 0
    const id = setInterval(() => {
      n += 1
      setChecked((c) => c + 3 + (n % 5))
      if (n % 6 === 0 && n / 6 <= INCOMING.length) {
        const next = INCOMING[n / 6 - 1]
        const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })
        setRows((r) => [{ time: now, ...next }, ...r].slice(0, 6))
      }
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const stats = [
    { key: 'checked', value: checked.toLocaleString('en-IN') },
    { key: 'stopped', value: String(37 + rows.length - FLAGGED.length) },
    { key: 'saved', value: '₹18.4 lakh' },
    { key: 'falseAlarms', value: '0.6' },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-bold text-blue-600">Hunter Engine</span>
          <h1 className="m-0 text-[28px] font-extrabold">{t('bank.title')}</h1>
        </div>
        <span className="text-sm text-ink-muted">
          {t('bank.demoBank')} <strong className="text-ink">Kovai Co-op Bank</strong>
        </span>
      </header>
      <nav aria-label={t('bank.sections')} className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a key={s} href={`#${s}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-ink no-underline hover:border-blue-500">
            {t(`bank.nav.${s}`)}
          </a>
        ))}
      </nav>
      <dl className="m-0 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.key} className="flex flex-col gap-1">
            <dt className="text-[13px] text-ink-muted">{t(`bank.stat.${s.key}`)}</dt>
            <dd className="font-money m-0 text-[28px] font-semibold">{s.value}</dd>
          </Card>
        ))}
      </dl>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Card id="live" padding="lg" className="flex scroll-mt-6 flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-base font-extrabold">{t('bank.flagged')}</h2>
            <Badge tone="safe" dot>
              {t('bank.live')}
            </Badge>
          </div>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-muted">
                <th className="py-2 font-semibold">{t('bank.col.time')}</th>
                <th className="py-2 font-semibold">{t('bank.col.payment')}</th>
                <th className="py-2 text-right font-semibold">{t('bank.col.score')}</th>
                <th className="py-2 text-right font-semibold">{t('bank.col.action')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.time}-${r.what}`} className={cn('border-t border-line', i === 0 && rows.length > FLAGGED.length && 'bg-danger-100/40')}>
                  <td className="py-3 pr-3 text-ink-muted tabular-nums">{r.time}</td>
                  <td className="py-3 pr-3">
                    <span className="block font-bold">{r.what}</span>
                    <span className="text-xs text-ink-muted">{t(`bank.why.${r.why}`)}</span>
                  </td>
                  <td className={cn('py-3 text-right font-extrabold tabular-nums', r.score >= 70 ? 'text-danger-600' : 'text-caution-600')}>{r.score}</td>
                  <td className="py-3 text-right">
                    <Badge tone={ACTION_TONE[r.action]}>{t(`bank.action.${r.action}`)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card id="map" padding="lg" className="flex scroll-mt-6 flex-col gap-3">
          <h2 className="m-0 text-base font-extrabold">{t('bank.mapTitle')}</h2>
          <p className="m-0 text-sm text-ink-muted">{t('bank.mapBody')}</p>
          <MuleMap frozen={frozen} label={t('bank.mapTitle')} />
          <div className="flex gap-4 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-danger-600" />{t('bank.legend.collector')}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-caution-600" />{t('bank.legend.mule')}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-blue-600" />{t('bank.legend.victim')}</span>
          </div>
          {frozen ? (
            <p role="status" className="m-0 flex items-center gap-2 font-bold text-safe-600">
              <CircleCheck size={18} aria-hidden />
              {t('bank.frozen')}
            </p>
          ) : (
            <Button variant="danger" icon={<Snowflake size={18} aria-hidden />} onClick={() => setFrozen(true)}>
              {t('bank.freeze')}
            </Button>
          )}
        </Card>
        <ScamNetwork />
        <GuardrailPanel />
        <Card padding="lg" className="flex flex-col gap-3 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-base font-extrabold">{t('bank.sharedTitle')}</h2>
            <Badge tone="safe" dot>
              {t('bank.live')}
            </Badge>
          </div>
          {shared?.length ? (
            <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-5">
              {shared.map((r) => (
                <li key={r.key} className="flex flex-col rounded-2xl bg-surface-soft p-3">
                  <span className="font-money text-2xl font-semibold text-danger-600">{r.count}</span>
                  <span className="truncate text-sm font-bold">{r.shown}</span>
                  <span className="text-xs text-ink-muted">{t(`report2.target.${r.type}`)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="m-0 text-sm text-ink-muted">{t('bank.sharedEmpty')}</p>
          )}
        </Card>
        <Card id="trends" padding="lg" className="flex scroll-mt-6 flex-col gap-4">
          <h2 className="m-0 text-base font-extrabold">{t('bank.trends')}</h2>
          <div className="flex h-36 items-end gap-3" role="img" aria-label={t('bank.trendsLabel', { list: WEEK.join(', ') })}>
            {WEEK.map((v, i) => (
              <span key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-xs font-bold text-ink-muted">{v}</span>
                <span className="grow-y bg-brand w-full rounded-t-lg" style={{ height: `${(v / 40) * 100}px` }} />
                <span className="text-xs text-ink-muted">{t(`bank.day.${i}`)}</span>
              </span>
            ))}
          </div>
          <div className="flex h-3 overflow-hidden rounded-full">
            {SHARE.map((s) => (
              <span key={s.key} className={s.color} style={{ width: `${s.pct}%` }} />
            ))}
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm">
            {SHARE.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span className={cn('size-3 rounded', s.color)} />
                {t(`bank.share.${s.key}`)} {s.pct}%
              </li>
            ))}
          </ul>
        </Card>
        <Card id="audit" padding="lg" className="flex scroll-mt-6 flex-col gap-3">
          <h2 className="m-0 text-base font-extrabold">{t('bank.audit')}</h2>
          <p className="m-0 flex items-center gap-2 font-bold text-safe-600">
            <CircleCheck size={18} aria-hidden />
            {t('bank.matches')}
          </p>
          <p className="m-0 text-sm text-ink-muted">Merkle root 0x9a1c…4e07 · {t('verify.practice')}</p>
          <div className="flex items-center gap-2 rounded-2xl bg-surface-soft p-3">
            <code className="flex-1 text-sm">hs_test_••••••••7f2a</code>
            <Button
              variant="secondary"
              icon={<Copy size={16} aria-hidden />}
              onClick={() => {
                void navigator.clipboard?.writeText('hs_test_••••••••7f2a').catch(() => {})
                setCopied(true)
              }}
            >
              {copied ? t('family.copied') : t('bank.copy')}
            </Button>
          </div>
          <pre className="bg-hero m-0 overflow-x-auto rounded-2xl p-4 text-[13px] text-[#e6eaff]">{`POST /v1/score
{ "upi": "rbi.safe.acc@ybl", "amount": 48000,
  "signals": ["on_call", "new_receiver"] }
→ { "score": 94, "level": "red" }`}</pre>
          <p className="m-0 text-[13px] text-ink-muted">{t('bank.sdk')}</p>
        </Card>
      </div>
    </div>
  )
}

/** One collector, six mule accounts, and the victims who paid into them. */
function MuleMap({ frozen, label }: { frozen: boolean; label: string }) {
  const cx = 200
  const cy = 120
  const mules = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2
    return { x: cx + Math.cos(a) * 80, y: cy + Math.sin(a) * 72, a }
  })
  const victims = mules.flatMap((m, i) =>
    Array.from({ length: i === 5 ? 6 : 7 }, (_, j) => {
      const a = m.a + (j - 3) * 0.13
      return { x: cx + Math.cos(a) * 165, y: cy + Math.sin(a) * 108, mx: m.x, my: m.y }
    }),
  )
  return (
    <svg viewBox="0 0 400 240" role="img" aria-label={label} className="w-full">
      {victims.map((v, i) => (
        <line key={`vl${i}`} x1={v.x} y1={v.y} x2={v.mx} y2={v.my} stroke="#c7d2fe" strokeWidth="1" />
      ))}
      {mules.map((m, i) => (
        <line key={`ml${i}`} x1={m.x} y1={m.y} x2={cx} y2={cy} stroke={frozen ? '#94a3b8' : '#f2600c'} strokeWidth="2" />
      ))}
      {victims.map((v, i) => (
        <circle key={`v${i}`} cx={v.x} cy={v.y} r="4" fill="#2563eb" opacity="0.8" />
      ))}
      {mules.map((m, i) => (
        <circle key={`m${i}`} cx={m.x} cy={m.y} r="9" fill={frozen ? '#94a3b8' : '#f2600c'} stroke="#fff" strokeWidth="2" />
      ))}
      <circle cx={cx} cy={cy} r="16" fill={frozen ? '#64748b' : '#dc2626'} stroke="#fff" strokeWidth="3" />
      {frozen ? (
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="14" fill="#fff">
          ❄
        </text>
      ) : null}
    </svg>
  )
}
