import { Loader2, Lock, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { Avatar, Card, PinPad } from '../../components/ui'
import { rupees } from '../../lib/format'
import { DEMO_UID, recordPayment } from '../account/ledger'
import { DEMO_UPI_PIN, hasPin } from '../account/practice'
import { bankOf, useAccount } from '../account/useAccount'
import { usePinCheck } from '../account/usePinCheck'
import { useCallAtPin } from './call'
import { makeReference, readPayment, savePayment } from './draft'

/**
 * The PIN step, reached only after our check let the payment through. It asks for the UPI PIN of the account that pays.
 * Practice keypad: with a live bank the UPI PIN goes only into NPCI's own secure screen, never into our app.
 */
export function UpiPinPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [draft] = useState(readPayment)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const { accounts, uid, ready } = useAccount()
  const account = accounts.find((a) => a.id === draft?.account) ?? accounts[0]
  const name = `upi.${account?.id ?? 'main'}` as const

  const send = async () => {
    if (!draft) return
    setSending(true)
    setFailed(false)
    await new Promise((r) => setTimeout(r, 1200))
    const reference = makeReference()
    const at = new Date().toISOString()
    try {
      await recordPayment({
        name: draft.name,
        upi: draft.upi,
        amount: draft.amount,
        status: draft.result?.level === 'amber' || draft.result?.level === 'red' ? 'warned' : 'safe',
        score: draft.result?.score,
        reasons: draft.result?.reasons,
        note: draft.note,
        ref: reference,
        at,
        account: account?.id,
      })
    } catch {
      setSending(false)
      return setFailed(true)
    }
    savePayment({ ...draft, reference, at })
    void navigate('/pay/done', { replace: true })
  }
  useCallAtPin(draft, sending)
  const pin = usePinCheck(uid ?? '', name, () => void send())

  if (!ready) return null
  if (!draft?.cleared || draft.reference || !account || !uid) return <Navigate to="/pay" replace />
  // A new phone, or an account linked before UPI PINs were added.
  if (!hasPin(uid, name)) return <Navigate to={`/setup/upi-pin?account=${account.id}&next=/pay/pin`} replace />

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <span className="inline-flex items-center gap-2 self-center rounded-full bg-safe-100 px-3.5 py-1.5 text-[13px] font-bold text-safe-700">
        <ShieldCheck size={16} aria-hidden />
        {t('upiPin.protected')}
      </span>
      <Card className="flex flex-col items-center gap-2 text-center">
        <Avatar name={draft.name} />
        <span className="text-sm text-ink-muted">{t('upiPin.payingFrom', { name: draft.name, bank: bankOf(account.bankCode).label, last4: account.last4 })}</span>
        <span className="font-money text-[44px] leading-none font-semibold">{rupees(draft.amount)}</span>
      </Card>
      <h1 className="m-0 text-center text-xl font-extrabold">{t('upiPin.enter', { count: 6 })}</h1>
      {uid === DEMO_UID ? <p className="m-0 -mt-3 text-center text-sm text-ink-muted">{t('upiPin.demo', { pin: DEMO_UPI_PIN })}</p> : null}
      {failed || pin.message ? (
        <p role="alert" className="m-0 rounded-2xl bg-danger-100 px-4 py-3 text-center text-sm font-semibold text-danger-700">
          {failed ? t('upiPin.failed') : pin.message}
        </p>
      ) : null}
      {sending ? (
        <p role="status" className="m-0 flex items-center justify-center gap-2 py-10 text-base font-bold text-blue-600">
          <Loader2 size={22} aria-hidden className="animate-spin" />
          {t('upiPin.sending')}
        </p>
      ) : (
        <PinPad length={6} value={pin.value} error={pin.wrong} onChange={pin.onChange} />
      )}
      <p className="m-0 flex items-center justify-center gap-2 text-center text-xs text-ink-muted">
        <Lock size={14} aria-hidden className="shrink-0" />
        {t('upiPin.secure')}
      </p>
    </div>
  )
}
