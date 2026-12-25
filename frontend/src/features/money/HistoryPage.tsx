import { CalendarDays, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { Button, Card, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { dayLabel, localeFor, shortDateTime } from '../../lib/format'
import { type Payment, type PaymentStatus } from '../../lib/sample'
import { useAccount } from '../account/useAccount'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { levelFromScore } from '../shield/score'
import { PaymentAmount, PaymentAvatar, PaymentRow, StatusBadge } from './PaymentRow'

type Filter = 'all' | PaymentStatus

const FILTERS: Filter[] = ['all', 'safe', 'warned', 'stopped', 'received']

const scoreColour = { green: 'text-safe-600', amber: 'text-caution-600', red: 'text-danger-600' }

function useFiltered(payments: Payment[], filter: Filter, query: string) {
  return useMemo(() => {
    const q = query.trim().toLowerCase()
    return payments.filter((p) => (filter === 'all' || p.status === filter) && (!q || `${p.name} ${p.upi}`.toLowerCase().includes(q)))
  }, [payments, filter, query])
}

function groupByDay(payments: Payment[], lang: string) {
  const groups = new Map<string, Payment[]>()
  for (const p of payments) {
    const label = dayLabel(p.at, lang)
    groups.set(label, [...(groups.get(label) ?? []), p])
  }
  return [...groups.entries()]
}

export function HistoryPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const laptop = useIsLaptop()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<Filter>('all')
  const query = params.get('q') ?? ''
  const payments = useAccount().payments
  const shown = useFiltered(payments, filter, query)
  const count = (f: Filter) => payments.filter((p) => f === 'all' || p.status === f).length

  const chips = (
    <div role="tablist" aria-label={t('history.filter')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          role="tab"
          aria-selected={filter === f}
          onClick={() => setFilter(f)}
          className={cn(
            'cursor-pointer rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap transition',
            filter === f ? 'bg-brand border-0 text-white shadow-[var(--shadow-cta)]' : 'border border-line bg-white text-ink hover:border-blue-500',
          )}
        >
          {t(`history.filters.${f}`)}
          {laptop ? <span className="opacity-70"> · {count(f)}</span> : null}
        </button>
      ))}
    </div>
  )

  const search = (
    <label className="flex h-12 items-center gap-2.5 rounded-[14px] border border-line bg-white px-4 lg:w-[320px]">
      <Search size={18} aria-hidden className="text-ink-muted" />
      <span className="sr-only">{t('history.search')}</span>
      <input
        type="search"
        value={query}
        onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        placeholder={t('history.search')}
        className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none"
      />
    </label>
  )

  const empty = <p className="m-0 p-6 text-center text-ink-muted">{t('history.empty')}</p>

  if (!laptop) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={t('nav.history')} />
        {search}
        {chips}
        {shown.length === 0
          ? empty
          : groupByDay(shown, lang).map(([day, items]) => (
              <section key={day} aria-label={day} className="flex flex-col gap-1">
                <h2 className="m-0 px-1 text-xs font-extrabold tracking-[0.8px] text-ink-muted uppercase">{day}</h2>
                <Card padding="none" className="px-2 py-1">
                  <ul className="m-0 list-none p-0">
                    {items.map((p) => (
                      <PaymentRow key={p.id} payment={p} />
                    ))}
                  </ul>
                </Card>
              </section>
            ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('history.title')}
        actions={
          <>
            {search}
            <span className="inline-flex h-12 items-center gap-2 rounded-[14px] border border-line bg-white px-4 text-sm font-semibold">
              <CalendarDays size={18} aria-hidden className="text-ink-muted" />
              {new Date('2026-12-01').toLocaleDateString(localeFor(lang), { month: 'long', year: 'numeric' })}
            </span>
          </>
        }
      />
      {chips}
      <Card padding="none" className="overflow-hidden">
        {shown.length === 0 ? (
          empty
        ) : (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="text-xs tracking-wide text-ink-muted uppercase">
                <th className="px-6 py-3.5 font-bold">{t('history.col.whoBoth')}</th>
                <th className="px-3 py-3.5 font-bold">{t('history.col.dateTime')}</th>
                <th className="px-3 py-3.5 font-bold">{t('history.col.check')}</th>
                <th className="px-3 py-3.5 font-bold">{t('history.col.score')}</th>
                <th className="px-6 py-3.5 text-right font-bold">{t('history.col.amount')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-t border-line hover:bg-surface-soft">
                  <td className="px-6 py-3">
                    <Link to={`/history/${p.id}`} className="flex items-center gap-3 font-bold text-ink no-underline">
                      <PaymentAvatar payment={p} />
                      <span className="flex flex-col">
                        {p.status === 'stopped' ? p.upi : p.name}
                        {p.status === 'stopped' ? <span className="text-xs font-semibold text-danger-600">{p.name}</span> : null}
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-ink-muted">{shortDateTime(p.at, lang)}</td>
                  <td className="px-3 py-3">
                    <StatusBadge payment={p} />
                  </td>
                  <td className={cn('px-3 py-3 font-display font-extrabold', p.score !== undefined && scoreColour[levelFromScore(p.score)])}>
                    {p.score ?? '—'}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <PaymentAmount payment={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Button variant="secondary" className="self-center" disabled>
        {t('history.older')}
      </Button>
    </div>
  )
}
