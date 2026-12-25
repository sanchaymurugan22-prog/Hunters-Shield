import { CircleCheck, KeyRound, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { BackLink, Button, ButtonLink, StepProgress } from '../../components/ui'
import { BANKS } from '../../lib/sample'
import { saveProfile } from '../account/ledger'
import { hasPin } from '../account/practice'
import { bankOf, useAccount } from '../account/useAccount'
import { updateSession, useSession } from '../session/session'
import { BankTile } from './LinkBankPage'

/** Every linked bank account, with "Add another account". The last step of setup, and "Bank accounts" in Profile. */
export function AccountsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { setupDone, signedIn } = useSession()
  const { accounts, uid, ready } = useAccount()
  // After a refresh the accounts take a moment to arrive.
  if (!ready && signedIn) return null
  if (!uid || (ready && !accounts.length)) return <Navigate to="/setup/link-bank" replace />
  const missing = accounts.find((a) => !hasPin(uid, `upi.${a.id}`))

  const finish = async () => {
    await saveProfile({ setupDone: true }).catch(() => {})
    updateSession({ setupDone: true })
    void navigate('/', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      {setupDone ? (
        <div>
          <BackLink to="/profile" />
        </div>
      ) : (
        <div className="flex h-11 items-center pr-[124px] lg:pr-0">
          <StepProgress step={5} total={5} />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[26px] font-extrabold">{t('accounts.title')}</h1>
        <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('accounts.body')}</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {accounts.map((a) => (
          <li key={a.id} className="card flex items-center gap-3 p-4">
            <BankTile bank={bankOf(a.bankCode)} size="lg" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold">
                {bankOf(a.bankCode).name} ••{a.last4}
              </span>
              <span className="truncate text-[13px] text-ink-muted">{a.upiId}</span>
            </span>
            {hasPin(uid, `upi.${a.id}`) ? (
              <CircleCheck size={24} aria-label={t('accounts.pinSet')} className="shrink-0 text-safe-600" />
            ) : (
              <Link to={`/setup/upi-pin?account=${a.id}`} className="inline-flex shrink-0 items-center gap-1.5 py-2 text-sm font-bold text-blue-600 no-underline">
                <KeyRound size={16} aria-hidden />
                {t('accounts.setPin')}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {accounts.length < BANKS.length ? (
        <ButtonLink to="/setup/link-bank" variant="secondary" size="lg" block icon={<Plus size={18} aria-hidden />}>
          {t('accounts.add')}
        </ButtonLink>
      ) : null}
      {setupDone ? null : (
        <Button size="lg" block disabled={!!missing} onClick={() => void finish()}>
          {t('common.continue')}
        </Button>
      )}
    </div>
  )
}
