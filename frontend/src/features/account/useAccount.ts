import { BANKS, SAMPLE_UPI_ID, SAMPLE_USER } from '../../lib/sample'
import { useSession } from '../session/session'
import { useLedger } from './ledger'

/** Everything the money screens show about the person's account, with safe fallbacks while it loads. */
export function useAccount() {
  const ledger = useLedger()
  const session = useSession()
  const profile = ledger.profile
  const bank = BANKS.find((b) => b.code === profile?.bankCode) ?? BANKS[0]
  return {
    ready: ledger.ready,
    name: profile?.name || session.name || SAMPLE_USER.name,
    email: profile?.email || session.email || '',
    balance: ledger.balance,
    last4: profile?.last4 ?? SAMPLE_USER.accountLast4,
    bank,
    upiId: profile?.upiId ?? SAMPLE_UPI_ID,
    usualAmount: profile?.usualAmount,
    payments: ledger.payments,
  }
}
