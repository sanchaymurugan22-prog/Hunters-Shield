import { CheckCircle2, Info, Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { BackLink, Button, StepProgress } from '../../components/ui'
import { cn } from '../../lib/cn'
import { BANKS, type Bank } from '../../lib/sample'
import { useAccount } from '../account/useAccount'
import { openAccount } from '../account/ledger'
import { practiceLast4, practiceUpi } from '../account/practice'
import { getSession } from '../session/session'
import { readDraft, saveDraft } from './draft'

export function BankTile({ bank, size = 'md' }: { bank: Bank; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br font-extrabold text-white',
        bank.tone,
        size === 'lg' ? 'size-12 text-sm' : 'size-11 text-[13px]',
      )}
    >
      {bank.short}
    </span>
  )
}

/**
 * Find the bank account linked to the person's mobile number.
 * Part A uses practice accounts; real linking goes through an NPCI partner bank (see docs).
 */
export function LinkBankPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Bank | null>(() => BANKS.find((b) => b.code === readDraft().bankCode) ?? null)
  const [searching, setSearching] = useState(false)
  const [linking, setLinking] = useState(false)
  const [failed, setFailed] = useState(false)
  const session = getSession()
  const { accounts } = useAccount()
  const linked = accounts.map((a) => a.bankCode)
  // The first account keeps the number it always had; each further bank gets its own.
  const last4 = practiceLast4(`${session.uid ?? 'demo'}${accounts.length ? (selected?.code ?? '') : ''}`)
  const mobile = readDraft().mobile ?? ''

  const link = async () => {
    if (!selected) return
    setLinking(true)
    try {
      const id = await openAccount(selected.code, last4, practiceUpi(session.name ?? '', last4))
      saveDraft({ bankCode: undefined })
      void navigate(`/setup/upi-pin?account=${id}`)
    } catch {
      setFailed(true)
    } finally {
      setLinking(false)
    }
  }

  // A short pause while the (practice) bank looks up accounts for this mobile number.
  useEffect(() => {
    if (!searching) return
    const timer = setTimeout(() => setSearching(false), 900)
    return () => clearTimeout(timer)
  }, [searching])

  const free = BANKS.filter((b) => !linked.includes(b.code))
  const q = query.trim().toLowerCase()
  const shown = (q ? free.filter((b) => `${b.name} ${b.code}`.toLowerCase().includes(q)) : free.slice(0, 8)).slice(0, 8)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4 pr-[124px] lg:pr-0">
        <BackLink to={accounts.length ? '/setup/accounts' : '/setup/about-you'} />
        {session.setupDone ? null : <StepProgress step={5} total={5} />}
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[26px] font-extrabold">{t(accounts.length ? 'linkBank.another' : 'linkBank.title')}</h1>
        <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('linkBank.body')}</p>
      </div>

      <label className="flex h-13 items-center gap-2.5 rounded-2xl border border-line bg-white px-4 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
        <Search size={20} aria-hidden className="text-ink-muted" />
        <span className="sr-only">{t('linkBank.search')}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('linkBank.search')}
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
        />
      </label>

      <div role="radiogroup" aria-label={t('linkBank.choose')} className="grid grid-cols-4 gap-2.5">
        {shown.map((bank) => {
          const isSelected = selected?.code === bank.code
          return (
            <button
              key={bank.code}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={bank.name}
              onClick={() => {
                setSelected(bank)
                setSearching(true)
                saveDraft({ bankCode: bank.code })
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-white px-1 py-3 text-xs font-semibold text-ink shadow-[var(--shadow-card)]',
                isSelected ? 'border-2 border-blue-600' : 'border border-line hover:border-blue-500',
              )}
            >
              <BankTile bank={bank} />
              <span className="w-full truncate text-center">{bank.label}</span>
            </button>
          )
        })}
        {shown.length === 0 ? <p className="col-span-4 m-0 text-sm text-ink-muted">{t('linkBank.none')}</p> : null}
      </div>

      {selected ? (
        <div className="flex flex-col gap-2.5" aria-live="polite">
          {searching ? (
            <div className="card flex items-center gap-3 p-4 text-sm font-semibold text-ink-muted">
              <Loader2 size={20} aria-hidden className="animate-spin text-blue-600" />
              {t('linkBank.searching', { mobile: mobile || '••••••••••' })}
            </div>
          ) : (
            <>
              <span className="text-[13px] font-bold tracking-wide text-safe-700 uppercase">{t('linkBank.found')}</span>
              <div className="card flex items-center gap-3 p-4">
                <BankTile bank={selected} size="lg" />
                <span className="flex flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-bold">{t('linkBank.account', { last4: last4 })}</span>
                  <span className="text-[13px] text-ink-muted">{selected.name}</span>
                </span>
                <CheckCircle2 size={24} aria-hidden className="text-safe-600" />
              </div>
            </>
          )}
        </div>
      ) : null}

      <p className="m-0 flex gap-2 text-xs leading-[18px] text-ink-muted">
        <Info size={16} aria-hidden className="shrink-0" />
        {t('linkBank.practice')}
      </p>

      {failed ? (
        <p role="alert" className="m-0 rounded-2xl bg-danger-100 px-4 py-3 text-sm font-semibold text-danger-700">
          {t('linkBank.failed')}
        </p>
      ) : null}
      <Button size="lg" block disabled={!selected || searching || linking} onClick={() => void link()}>
        {selected && !searching ? t('linkBank.linkNamed', { bank: selected.code, last4: last4 }) : t('linkBank.link')}
      </Button>
    </div>
  )
}
