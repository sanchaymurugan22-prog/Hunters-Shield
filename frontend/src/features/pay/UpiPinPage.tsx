import { Loader2, Lock, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { Avatar, Card, PinPad } from '../../components/ui'
import { rupees } from '../../lib/format'
import { recordPayment } from '../account/ledger'
import { useAccount } from '../account/useAccount'
import { makeReference, readPayment, savePayment } from './draft'

const UPI_PIN_LENGTH = 6

/**
 * The PIN step, reached only after the Shield Score allows it.
 * In Part A this is a practice keypad: digits are never kept or sent. With a live bank,
 * the UPI PIN goes only into NPCI's own secure screen (the "Common Library"), never into our app.
 */
export function UpiPinPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [draft] = useState(readPayment)
  const [pin, setPin] = useState('')
  const [failed, setFailed] = useState(false)
  const account = useAccount()
  const sending = pin.length === UPI_PIN_LENGTH

  useEffect(() => {
    if (!sending || !draft) return
    const timer = setTimeout(async () => {
      const reference = makeReference()
      const at = new Date().toISOString()
      try {
        await recordPayment({
          name: draft.name,
          upi: draft.upi,
          amount: draft.amount,
          status: draft.result?.level === 'amber' ? 'warned' : 'safe',
          score: draft.result?.score,
          reasons: draft.result?.reasons,
          note: draft.note,
          ref: reference,
          at,
        })
      } catch {
        setFailed(true)
        setPin('')
        return
      }
      savePayment({ ...draft, reference, at })
      void navigate('/pay/done', { replace: true })
    }, 1400)
    return () => clearTimeout(timer)
  }, [sending, draft, navigate])

  if (!draft) return <Navigate to="/pay" replace />

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <span className="inline-flex items-center gap-2 self-center rounded-full bg-safe-100 px-3.5 py-1.5 text-[13px] font-bold text-safe-700">
        <ShieldCheck size={16} aria-hidden />
        {t('upiPin.protected')}
      </span>
      <Card className="flex flex-col items-center gap-2 text-center">
        <Avatar name={draft.name} />
        <span className="text-sm text-ink-muted">{t('upiPin.paying', { name: draft.name, last4: account.last4 })}</span>
        <span className="font-money text-[44px] leading-none font-semibold">{rupees(draft.amount)}</span>
      </Card>
      <h1 className="m-0 text-center text-xl font-extrabold">{t('upiPin.enter', { count: UPI_PIN_LENGTH })}</h1>
      {failed ? (
        <p role="alert" className="m-0 rounded-2xl bg-danger-100 px-4 py-3 text-center text-sm font-semibold text-danger-700">
          {t('upiPin.failed')}
        </p>
      ) : null}
      {sending && !failed ? (
        <p role="status" className="m-0 flex items-center justify-center gap-2 py-10 text-base font-bold text-blue-600">
          <Loader2 size={22} aria-hidden className="animate-spin" />
          {t('upiPin.sending')}
        </p>
      ) : (
        <PinPad length={UPI_PIN_LENGTH} value={pin} onChange={setPin} />
      )}
      <p className="m-0 flex items-center justify-center gap-2 text-xs text-ink-muted">
        <Lock size={14} aria-hidden />
        {t('upiPin.secure')}
      </p>
    </div>
  )
}
