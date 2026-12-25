import {
  ArrowDownToLine,
  AtSign,
  Bell,
  ChevronRight,
  CircleCheck,
  FileText,
  Landmark,
  LifeBuoy,
  MessageCircle,
  Plus,
  ScanLine,
  ScanSearch,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { Avatar, Button, ButtonLink, Card, HeroCard } from '../../components/ui'
import { cn } from '../../lib/cn'
import { localeFor, partOfDay, rupees, shortDateTime } from '../../lib/format'
import { initials } from '../../lib/initials'
import { SAMPLE_MONTH } from '../../lib/sample'
import { DEMO_UID } from '../account/ledger'
import { useAccount } from '../account/useAccount'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { VoiceBar } from '../voice/VoiceBar'
import { caseId, saveFiling, useFilings, waitingCase } from '../recovery/filing'
import { usePeople } from './people'
import { PaymentAmount, PaymentAvatar, PaymentRow, StatusBadge } from './PaymentRow'

interface Action {
  key: string
  to: string
  icon: LucideIcon
  tone: string
}

const ACTIONS: Action[] = [
  { key: 'payContact', to: '/pay', icon: UserPlus, tone: 'from-[#3b6bf0] to-[#6d28d9] shadow-[0_10px_20px_-8px_rgb(59_107_240/0.6)]' },
  { key: 'balance', to: '/balance', icon: Landmark, tone: 'from-[#ffa23a] to-[#f2600c] shadow-[0_10px_20px_-8px_rgb(242_96_12/0.6)]' },
  { key: 'payUpi', to: '/pay?by=upi', icon: AtSign, tone: 'from-[#8b5cf6] to-[#5b21b6] shadow-[0_10px_20px_-8px_rgb(109_40_217/0.6)]' },
  { key: 'receive', to: '/receive', icon: ArrowDownToLine, tone: 'from-[#22c55e] to-[#0b7a3b] shadow-[0_10px_20px_-8px_rgb(18_161_80/0.6)]' },
  { key: 'scamCheck', to: '/scanner', icon: ScanSearch, tone: 'from-[#1e3a8a] to-[#0a1a3f] shadow-[0_10px_20px_-8px_rgb(10_26_63/0.55)]' },
  { key: 'askHunter', to: '/ask', icon: MessageCircle, tone: 'from-[#0ea5e9] to-[#1d4ed8] shadow-[0_10px_20px_-8px_rgb(14_165_233/0.6)]' },
  { key: 'family', to: '/family', icon: Users, tone: 'from-[#f43f5e] to-[#9d174d] shadow-[0_10px_20px_-8px_rgb(244_63_94/0.55)]' },
  { key: 'gotScammed', to: '/recovery', icon: LifeBuoy, tone: 'from-[#ef4444] to-[#991b1b] shadow-[0_10px_20px_-8px_rgb(220_38_38/0.6)]' },
]

function useName() {
  return useAccount().name
}

function NotificationsButton() {
  const { t } = useTranslation()
  return (
    <Link
      to="/notifications"
      aria-label={t('home.notifications', { count: 2 })}
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-line bg-white text-ink"
    >
      <Bell size={21} aria-hidden />
      <span aria-hidden className="bg-danger absolute top-2.5 right-2.5 size-2.5 rounded-full border-2 border-white" />
    </Link>
  )
}

/** The dark card on top: one tap to scan and pay. The balance is behind "Check balance" and a UPI PIN. */
function ScanHero({ withActions }: { withActions: boolean }) {
  const { t } = useTranslation()
  return (
    <HeroCard className="flex flex-col gap-4 p-5 lg:gap-5 lg:p-7">
      <span className="inline-flex items-center gap-2 self-start rounded-full bg-[rgb(29_78_216/0.25)] py-1.5 pr-3 pl-2 text-[13px] font-bold text-[#dde3ff]">
        <ShieldCheck size={16} aria-hidden />
        {t('shell.protectionOn')}
      </span>
      <Link to="/scan" className="press flex items-center gap-4 text-white no-underline lg:gap-6">
        <span className="relative flex size-20 shrink-0 items-center justify-center rounded-[24px] bg-[linear-gradient(145deg,#ffa23a,#f2600c)] shadow-[0_16px_32px_-12px_rgb(242_96_12/0.75)] lg:size-24">
          <ScanLine size={42} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-display text-[28px] leading-8 font-extrabold lg:text-[34px] lg:leading-10">{t('home.scanPay')}</span>
          <span className="text-sm leading-5 text-[#c7d2fe]">{t('home.scanPayBody')}</span>
        </span>
        <ChevronRight size={26} aria-hidden className="shrink-0 text-[#c7d2fe]" />
      </Link>
      <span className="flex items-center gap-2 text-[13px] text-[#c7d2fe] lg:text-sm">
        <span aria-hidden className="live-dot" />
        {t('home.watching')}
      </span>
      {withActions ? (
        <div className="grid grid-cols-4 gap-2.5">
          {ACTIONS.slice(0, 4).map(({ key, to, icon: Icon }) => (
            <Link
              key={key}
              to={to}
              className="flex flex-col items-center gap-2 rounded-2xl border border-white/14 bg-[linear-gradient(180deg,rgb(255_255_255/0.14)_0%,rgb(255_255_255/0.05)_100%)] px-2 py-3.5 text-center text-[13px] font-semibold text-white no-underline shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] press hover:bg-white/16"
            >
              <Icon size={22} aria-hidden />
              {t(`home.action.${key}`)}
            </Link>
          ))}
        </div>
      ) : null}
    </HeroCard>
  )
}

/** A scam was stopped and its complaint is written, but not filed yet: one card until it is, or until "Not now". */
function ComplaintWaiting() {
  const { t } = useTranslation()
  const { payments, uid } = useAccount()
  const filed = useFilings(uid)
  const [now] = useState(() => Date.now())
  const p = waitingCase(payments, filed, now)
  if (!p) return null
  return (
    <Card as="section" aria-label={t('home.complaint.title')} className="flex flex-wrap items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-danger-100 text-danger-600">
        <FileText size={22} aria-hidden />
      </span>
      <span className="flex min-w-[11rem] flex-1 flex-col">
        <span className="font-extrabold">{t('home.complaint.title')}</span>
        <span className="text-sm break-words text-ink-muted">{t('home.complaint.body', { amount: rupees(p.amount), upi: p.upi })}</span>
      </span>
      <span className="flex gap-2">
        <Button variant="ghost" onClick={() => saveFiling(uid, caseId({ start: p.at, upi: p.upi }), { later: true })}>
          {t('home.complaint.later')}
        </Button>
        <ButtonLink to={`/recovery/complaint?payment=${p.id}`}>{t('home.complaint.open')}</ButtonLink>
      </span>
    </Card>
  )
}

function QuickActions() {
  const { t } = useTranslation()
  return (
    <Card as="section" padding="none" aria-label={t('home.quickActions')} className="grid grid-cols-4 gap-x-1 gap-y-5 px-2.5 py-5">
      {ACTIONS.map(({ key, to, icon: Icon, tone }) => (
        <Link key={key} to={to} className="press flex flex-col items-center gap-2 text-ink no-underline">
          <span className={cn('relative flex size-14 items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-br text-white ring-1 ring-white/25 ring-inset', tone)}>
            <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.28)_0%,rgb(255_255_255/0)_100%)]" />
            <Icon size={24} aria-hidden />
          </span>
          <span className="text-center text-[13px] leading-4 font-semibold">{t(`home.action.${key}`)}</span>
        </Link>
      ))}
    </Card>
  )
}

/** Share of payments by safety level, as a bar (phone) or ring (laptop). */
function SafetySnapshot({ ring }: { ring: boolean }) {
  const { t, i18n } = useTranslation()
  const { payments, uid } = useAccount()
  const [thisMonth] = useState(() => new Date().toISOString().slice(0, 7))
  // The demo account shows its sample month. Everyone else sees their own payments.
  const own = payments.filter((p) => p.at.slice(0, 7) === thisMonth)
  const count = (s: string) => own.filter((p) => p.status === s).length
  const { month: which, safe, warned, stopped, saved } =
    uid === DEMO_UID
      ? SAMPLE_MONTH
      : { month: thisMonth, safe: count('safe'), warned: count('warned'), stopped: count('stopped'), saved: own.filter((p) => p.status === 'stopped').reduce((n, p) => n + p.amount, 0) }
  const total = safe + warned + stopped
  const month = new Date(`${which}-01`).toLocaleDateString(localeFor(i18n.resolvedLanguage ?? 'en'), { month: 'long' })
  const parts = [
    { key: 'safe', value: safe, color: '#12A150', bg: 'bg-safe' },
    { key: 'warned', value: warned, color: '#F2600C', bg: 'bg-caution' },
    { key: 'stopped', value: stopped, color: '#DC2626', bg: 'bg-danger' },
  ] as const
  const r = 52
  const c = 2 * Math.PI * r
  let offset = 0

  return (
    <Link to="/safety-report" className="card flex flex-col gap-3.5 px-5 py-4.5 text-ink no-underline transition hover:-translate-y-0.5 lg:gap-5 lg:p-6">
      <span className="flex items-center justify-between">
        <span className="text-base font-extrabold lg:text-lg">{t('home.snapshot', { month })}</span>
        <span className="flex items-center gap-1 text-sm font-semibold text-blue-600">
          <span className="hidden lg:inline">{t('home.fullReport')}</span>
          <ChevronRight size={18} aria-hidden />
        </span>
      </span>
      {ring ? (
        <span className="flex flex-1 flex-wrap items-center gap-7">
          <span className="relative size-35 shrink-0">
            <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={t('home.snapshotLabel', { safe, warned, stopped })}>
              <circle cx="70" cy="70" r={r} fill="none" stroke="#EEF1F6" strokeWidth="18" />
              {parts.map((p) => {
                const len = (p.value / Math.max(total, 1)) * c
                const el = (
                  <circle
                    key={p.key}
                    cx="70"
                    cy="70"
                    r={r}
                    fill="none"
                    stroke={p.color}
                    strokeWidth="18"
                    strokeDasharray={`${Math.max(len - 2, 1)} ${c}`}
                    strokeDashoffset={-offset}
                    className="draw"
                    transform="rotate(-90 70 70)"
                  />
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
          <span className="flex flex-1 flex-col gap-3.5">
            {parts.map((p) => (
              <span key={p.key} className="flex items-center gap-2.5 text-sm">
                <span aria-hidden className={cn('size-2.5 rounded-[3px]', p.bg)} />
                <span className="flex-1">{t(`home.legend.${p.key}`)}</span>
                <span className="text-[15px] font-extrabold">{p.value}</span>
              </span>
            ))}
            <span className="rounded-xl bg-safe-100 px-3 py-2.5 text-sm font-bold text-safe-700">{t('home.savedThisMonth', { amount: rupees(saved) })}</span>
          </span>
        </span>
      ) : (
        <>
          <span className="grid grid-cols-3 gap-2">
            <span className="flex flex-col gap-0.5">
              <span className="font-display text-2xl font-extrabold text-safe-600">{safe}</span>
              <span className="text-xs text-ink-muted">{t('home.stat.safe')}</span>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-display text-2xl font-extrabold text-danger-600">{stopped}</span>
              <span className="text-xs text-ink-muted">{t('home.stat.stopped')}</span>
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-money text-2xl font-semibold">{rupees(saved)}</span>
              <span className="text-xs text-ink-muted">{t('home.stat.saved')}</span>
            </span>
          </span>
          <span aria-hidden className="grow-x flex h-2 gap-1 overflow-hidden rounded-full">
            {parts.map((p) => (
              <span key={p.key} className={p.bg} style={{ flexGrow: p.value }} />
            ))}
          </span>
        </>
      )}
    </Link>
  )
}

function People() {
  const { t } = useTranslation()
  const people = usePeople().slice(0, 4)
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-base font-extrabold">{t('home.people')}</h2>
        <Link to="/pay" className="text-sm font-semibold text-blue-600 no-underline">
          {t('home.seeAll')}
        </Link>
      </div>
      <ul className="m-0 grid list-none grid-cols-5 gap-2 p-0">
        {people.map((p) => (
          <li key={p.upi}>
            <Link to={`/pay/amount?to=${encodeURIComponent(p.upi)}`} className="press flex flex-col items-center gap-1.5 text-ink no-underline">
              <Avatar name={p.name} />
              <span className="w-full truncate text-center text-[13px] font-semibold">{p.name.split(' ')[0]}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/pay" className="flex flex-col items-center gap-1.5 text-ink no-underline">
            <span className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-dashed border-[#c5ccda] text-ink-muted">
              <Plus size={20} aria-hidden />
            </span>
            <span className="text-[13px] font-semibold">{t('home.add')}</span>
          </Link>
        </li>
      </ul>
      <p className="m-0 mt-auto hidden gap-2.5 rounded-2xl bg-caution-100 p-3.5 text-sm leading-[21px] lg:flex">
        <MessageCircle size={18} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
        <span>
          {t('pay.callTip')}{' '}
          <Link to="/ask" className="font-bold text-blue-600 no-underline">
            {t('nav.askHunter')}
          </Link>{' '}
          {t('pay.callTipEnd')}
        </span>
      </p>
    </Card>
  )
}

function GuardianChecks() {
  const { t } = useTranslation()
  return (
    <Card className="flex flex-col justify-between gap-3.5">
      <h2 className="m-0 text-base font-extrabold">{t('home.guardianChecking')}</h2>
      {(['payments', 'calls', 'links', 'screenShare'] as const).map((k) => (
        <span key={k} className="flex items-center gap-2.5 text-sm">
          <CircleCheck size={18} aria-hidden className="shrink-0 text-safe-600" />
          {t(`home.checks.${k}`)}
        </span>
      ))}
    </Card>
  )
}

function SafetyTools() {
  const { t } = useTranslation()
  const tools = [
    { key: 'check', to: '/scanner', icon: ScanSearch, tone: 'blue' },
    { key: 'ask', to: '/ask', icon: MessageCircle, tone: 'purple' },
    { key: 'lost', to: '/recovery', icon: LifeBuoy, tone: 'danger' },
  ] as const
  return (
    <Card className="flex flex-col gap-2">
      <h2 className="m-0 mb-1 text-base font-extrabold">{t('home.safetyTools')}</h2>
      {tools.map(({ key, to, icon: Icon, tone }) => (
        <Link key={key} to={to} className="flex items-center gap-3 rounded-xl px-1 py-1.5 text-sm font-semibold text-ink no-underline hover:bg-surface-soft">
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-xl',
              tone === 'blue' && 'bg-blue-100 text-blue-600',
              tone === 'purple' && 'bg-[#f1eafd] text-purple-600',
              tone === 'danger' && 'bg-danger-100 text-danger-600',
            )}
          >
            <Icon size={18} aria-hidden />
          </span>
          <span className="flex-1">{t(`home.tools.${key}`)}</span>
          <ChevronRight size={16} aria-hidden className="text-ink-muted" />
        </Link>
      ))}
    </Card>
  )
}

function RecentPhone() {
  const { t } = useTranslation()
  const recent = useAccount().payments.slice(0, 3)
  return (
    <Card className="flex flex-col gap-2 px-3 pb-3">
      <div className="flex items-center justify-between px-2">
        <h2 className="m-0 text-base font-extrabold">{t('home.recent')}</h2>
        <Link to="/history" className="text-sm font-semibold text-blue-600 no-underline">
          {t('nav.history')}
        </Link>
      </div>
      <ul className="m-0 list-none p-0">
        {recent.map((p) => (
          <PaymentRow key={p.id} payment={p} />
        ))}
        {recent.length === 0 ? <li className="px-2 py-4 text-sm text-ink-muted">{t('home.noPayments')}</li> : null}
      </ul>
    </Card>
  )
}

function RecentTable() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const rows = useAccount().payments.slice(0, 4)
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between px-6 pt-5 pb-3">
        <h2 className="m-0 text-lg font-extrabold">{t('home.recent')}</h2>
        <Link to="/history" className="text-sm font-semibold text-blue-600 no-underline">
          {t('home.seeAllHistory')}
        </Link>
      </div>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="text-xs tracking-wide text-ink-muted uppercase">
            <th className="px-6 py-2.5 font-bold">{t('history.col.who')}</th>
            <th className="px-3 py-2.5 font-bold">{t('history.col.date')}</th>
            <th className="px-3 py-2.5 font-bold">{t('history.col.check')}</th>
            <th className="px-6 py-2.5 text-right font-bold">{t('history.col.amount')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} className="border-t border-line hover:bg-surface-soft">
              <td className="px-6 py-3">
                <Link to={`/history/${p.id}`} className="flex items-center gap-3 font-bold text-ink no-underline">
                  <PaymentAvatar payment={p} />
                  {p.name}
                </Link>
              </td>
              <td className="px-3 py-3 text-ink-muted">{shortDateTime(p.at, lang)}</td>
              <td className="px-3 py-3">
                <StatusBadge payment={p} />
              </td>
              <td className="px-6 py-3 text-right">
                <PaymentAmount payment={p} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

function PhoneHome() {
  const { t } = useTranslation()
  const name = useName()
  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          to="/profile"
          aria-label={t('nav.profile')}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(145deg,#070d2e_0%,#142273_100%)] text-[15px] font-bold text-white no-underline shadow-[0_0_0_2px_#fff,0_0_0_4px_#f6b23c]"
        >
          {initials(name)}
        </Link>
        <div className="flex flex-1 flex-col">
          <span className="text-[13px] text-ink-muted">{t(`home.greeting.${partOfDay()}`)}</span>
          <h1 className="m-0 text-lg font-extrabold">{name}</h1>
        </div>
        <NotificationsButton />
      </header>
      <ScanHero withActions={false} />
      <ComplaintWaiting />
      <QuickActions />
      <VoiceBar />
      <SafetySnapshot ring={false} />
      <People />
      <RecentPhone />
    </div>
  )
}

function LaptopHome() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const name = useName()
  const [query, setQuery] = useState('')
  const [now] = useState(() => new Date())
  const today = now.toLocaleDateString(localeFor(i18n.resolvedLanguage ?? 'en'), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    void navigate(`/history?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-sm text-ink-muted">{today}</span>
          <h1 className="m-0 text-[28px] font-extrabold">{t(`home.greetingName.${partOfDay()}`, { name: name.split(' ')[0] })}</h1>
        </div>
        <form role="search" onSubmit={onSearch} className="flex h-12 w-[340px] items-center gap-2.5 rounded-[14px] border border-line bg-white px-4">
          <Search size={18} aria-hidden className="text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('home.search')}
            placeholder={t('home.search')}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none"
          />
        </form>
        <NotificationsButton />
        <ButtonLink to="/pay" icon={<Plus size={18} aria-hidden />}>
          {t('home.newPayment')}
        </ButtonLink>
      </header>
      <ComplaintWaiting />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(380px,1fr))] gap-6">
        <ScanHero withActions />
        <SafetySnapshot ring />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
        <People />
        <GuardianChecks />
        <SafetyTools />
      </div>
      <RecentTable />
    </div>
  )
}

export function HomePage() {
  return useIsLaptop() ? <LaptopHome /> : <PhoneHome />
}
