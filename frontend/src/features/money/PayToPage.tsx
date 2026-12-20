import { CircleAlert, CircleCheck, Info, MessageCircle, Search, ShieldAlert, ShieldCheck, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Avatar, Badge, Button, Card, PageHeader, Segmented, TextField } from '../../components/ui'
import { CONTACTS, type Contact } from '../../lib/sample'
import { isMobile, normaliseMobile } from '../onboarding/validation'
import { checkReceiver, searchContacts, type ReceiverCheck } from './upi'

type Mode = 'contact' | 'upi' | 'phone'

const amountLink = (upi: string) => `/pay/amount?to=${encodeURIComponent(upi)}`

function TrustBadge({ contact }: { contact: Contact }) {
  const { t } = useTranslation()
  return contact.trust === 'trusted' ? (
    <Badge tone="safe">{t('pay.trusted')}</Badge>
  ) : (
    <Badge tone="caution">{t('pay.paidOnce')}</Badge>
  )
}

/** What we found out about the UPI ID being typed, shown as soon as it looks complete. */
function ReceiverResult({ check }: { check: ReceiverCheck }) {
  const { t } = useTranslation()
  if (check.kind === 'empty') return null
  if (check.kind === 'invalid')
    return (
      <p className="m-0 flex items-center gap-2 text-[13px] text-ink-muted">
        <Info size={16} aria-hidden /> {t('pay.upiHint')}
      </p>
    )
  if (check.kind === 'known')
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-[rgb(18_161_80/0.25)] bg-safe-100 p-3.5">
        <Avatar name={check.contact.name} />
        <span className="flex flex-1 flex-col">
          <span className="font-bold">{check.contact.name}</span>
          <span className="text-[13px] text-safe-700">
            {t('pay.nameMatches')} · {t(check.contact.trust === 'trusted' ? 'pay.trusted' : 'pay.paidOnce')}
            <span className="hidden lg:inline"> · {t('pay.timesPaid', { count: check.contact.timesPaid })}</span>
          </span>
        </span>
        <CircleCheck size={22} aria-hidden className="text-safe-600" />
      </div>
    )
  if (check.kind === 'reported')
    return (
      <div role="alert" className="flex items-center gap-3 rounded-2xl border border-[rgb(220_38_38/0.3)] bg-danger-100 p-3.5">
        <span className="bg-danger flex size-11 shrink-0 items-center justify-center rounded-full text-white">
          <ShieldAlert size={22} aria-hidden />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="font-bold text-danger-700">{t('pay.reportedTitle')}</span>
          <span className="text-[13px] text-danger-700">{t('pay.reportedBody', { count: check.reports })}</span>
        </span>
      </div>
    )
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[rgb(242_96_12/0.25)] bg-caution-100 p-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-caution-600">
        <UserRound size={22} aria-hidden />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-bold">{check.upi}</span>
        <span className="text-[13px] text-caution-700">{t('pay.newReceiver')}</span>
      </span>
    </div>
  )
}

function RecentReceivers() {
  const { t } = useTranslation()
  return (
    <section className="flex flex-col gap-1">
      <h2 className="m-0 mb-1 text-base font-extrabold">{t('pay.recent')}</h2>
      <ul className="m-0 list-none p-0">
        {CONTACTS.filter((c) => c.name !== 'Arjun' && c.name !== 'Ravi Kumar').map((c) => (
          <li key={c.upi}>
            <Link to={amountLink(c.upi)} className="flex items-center gap-3 rounded-2xl px-1 py-2.5 text-ink no-underline hover:bg-surface-soft">
              <Avatar name={c.name} size="sm" className="size-10" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-bold">{c.name}</span>
                <span className="truncate text-[13px] text-ink-muted">{c.upi}</span>
              </span>
              <TrustBadge contact={c} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Laptop side panel: the three checks made on every receiver, for the one being typed. */
function ChecksPanel({ check }: { check: ReceiverCheck }) {
  const { t } = useTranslation()
  const known = check.kind === 'known' ? check.contact : null
  const stats = [
    { key: 'name', value: known ? t('pay.check.matches') : '—', good: !!known },
    { key: 'age', value: known ? t('pay.check.years', { count: known.upiAgeYears }) : '—', good: !!known },
    { key: 'reports', value: check.kind === 'reported' ? String(check.reports) : known ? '0' : '—', good: check.kind !== 'reported' && !!known },
  ]
  return (
    <aside className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
          <ShieldCheck size={20} aria-hidden className="text-blue-600" />
          {t('pay.checkedTitle')}
        </h2>
        <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('pay.checkedBody')}</p>
        <dl className="m-0 grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.key} className="flex flex-col gap-0.5 rounded-xl bg-surface-soft p-3">
              <dd className={`m-0 font-display text-lg font-extrabold ${s.good ? 'text-safe-600' : ''}`}>{s.value}</dd>
              <dt className="text-xs text-ink-muted">{t(`pay.check.${s.key}`)}</dt>
            </div>
          ))}
        </dl>
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="m-0 text-base font-extrabold">{t('home.trusted')}</h2>
        <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0">
          {CONTACTS.filter((c) => c.trust === 'trusted').slice(0, 4).map((c) => (
            <li key={c.upi}>
              <Link to={amountLink(c.upi)} className="flex flex-col items-center gap-1.5 text-ink no-underline">
                <Avatar name={c.name} />
                <span className="text-[13px] font-semibold">{c.name.split(' ')[0]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex gap-3 rounded-2xl border border-[rgb(242_96_12/0.25)] bg-caution-100 p-4 text-sm leading-[21px]">
        <MessageCircle size={20} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
        <p className="m-0">
          {t('pay.callTip')}{' '}
          <Link to="/ask" className="font-bold text-blue-600 no-underline">
            {t('nav.askHunter')}
          </Link>{' '}
          {t('pay.callTipEnd')}
        </p>
      </div>
    </aside>
  )
}

export function PayToPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('by') === 'contact' ? 'contact' : params.get('by') === 'phone' ? 'phone' : 'upi')
  const [upi, setUpi] = useState('')
  const [mobile, setMobile] = useState('')
  const [contactQuery, setContactQuery] = useState('')
  const check = checkReceiver(upi)
  const canPayUpi = check.kind === 'known' || check.kind === 'new'
  const mobileOk = isMobile(mobile)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'upi' && canPayUpi) void navigate(amountLink(upi.trim().toLowerCase()))
    if (mode === 'phone' && mobileOk) void navigate(`/pay/amount?mobile=${normaliseMobile(mobile)}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('pay.title')} backTo="/" crumbs={[{ label: t('nav.home'), to: '/' }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-5">
            <h2 className="m-0 hidden text-xl font-extrabold lg:block">{t('pay.who')}</h2>
            <Segmented
              label={t('pay.who')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'contact', label: t('pay.mode.contact') },
                { value: 'upi', label: t('pay.mode.upi') },
                { value: 'phone', label: t('pay.mode.phone') },
              ]}
            />
            {mode === 'contact' ? (
              <div className="flex flex-col gap-3">
                <label className="flex h-12 items-center gap-2.5 rounded-2xl border border-line bg-white px-4">
                  <Search size={18} aria-hidden className="text-ink-muted" />
                  <span className="sr-only">{t('pay.searchContacts')}</span>
                  <input
                    type="search"
                    value={contactQuery}
                    onChange={(e) => setContactQuery(e.target.value)}
                    placeholder={t('pay.searchContacts')}
                    className="min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
                  />
                </label>
                <ul className="m-0 list-none p-0">
                  {searchContacts(contactQuery).map((c) => (
                    <li key={c.upi}>
                      <Link to={amountLink(c.upi)} className="flex items-center gap-3 rounded-2xl px-1 py-2.5 text-ink no-underline hover:bg-surface-soft">
                        <Avatar name={c.name} size="sm" className="size-10" />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-bold">{c.name}</span>
                          <span className="truncate text-[13px] text-ink-muted">{c.upi}</span>
                        </span>
                        <TrustBadge contact={c} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
                {mode === 'upi' ? (
                  <>
                    <TextField
                      label={t('pay.upiLabel')}
                      placeholder="name@bank"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={upi}
                      onChange={(e) => setUpi(e.target.value)}
                    />
                    <div aria-live="polite">
                      <ReceiverResult check={check} />
                    </div>
                  </>
                ) : (
                  <TextField
                    label={t('signup.mobile')}
                    leading="+91"
                    type="tel"
                    inputMode="numeric"
                    placeholder="98765 43210"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    hint={t('pay.phoneHint')}
                  />
                )}
                <Button type="submit" size="lg" block disabled={mode === 'upi' ? !canPayUpi : !mobileOk}>
                  {t('common.continue')}
                </Button>
              </form>
            )}
          </Card>
          <Card className="lg:p-6">
            <RecentReceivers />
          </Card>
          <p className="m-0 flex gap-2.5 rounded-2xl bg-surface-soft px-4 py-3.5 text-[13px] leading-[19px] text-[#3b4458] lg:hidden">
            <CircleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-600" />
            {t('pay.everyReceiver')}
          </p>
        </div>
        <div className="hidden lg:block">
          <ChecksPanel check={check} />
        </div>
      </div>
    </div>
  )
}
