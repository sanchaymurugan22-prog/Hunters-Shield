import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { BackLink } from '../../components/ui'
import { DEMO_UID } from '../account/ledger'
import { savePinHash } from '../account/practice'
import { bankOf, useAccount } from '../account/useAccount'
import { useSession } from '../session/session'
import { NewPin } from './NewPin'

/**
 * The UPI PIN of one bank account, set right after linking it (and again on a new phone).
 * Practice only: with a real bank this PIN is typed in the bank's own secure screen, never here.
 */
export function SetUpiPinPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { accounts, uid, ready } = useAccount()
  const { signedIn } = useSession()
  const next = params.get('next')
  // Only our own screens: a link from outside can't send someone elsewhere.
  const back = next && /^\/(?!\/)/.test(next) ? next : '/setup/accounts'
  const account = accounts.find((a) => a.id === params.get('account')) ?? accounts[0]
  // After a refresh the accounts take a moment to arrive.
  if (!ready && signedIn) return null
  if (!account || !uid) return <Navigate to="/setup/link-bank" replace />
  if (uid === DEMO_UID) return <Navigate to={back} replace />
  const bank = bankOf(account.bankCode)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <BackLink to={back} />
      </div>
      <NewPin
        title={t('setUpiPin.title')}
        body={t('setUpiPin.body', { bank: bank.name, last4: account.last4 })}
        button={t('setUpiPin.save')}
        onDone={async (pin) => {
          await savePinHash(uid, pin, `upi.${account.id}`)
          void navigate(back, { replace: true })
        }}
      >
        <p className="m-0 flex gap-3 rounded-2xl bg-caution-100 px-4 py-3.5 text-[13px] leading-[19px]">
          <ShieldAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
          {t('setUpiPin.warning')}
        </p>
      </NewPin>
    </div>
  )
}
