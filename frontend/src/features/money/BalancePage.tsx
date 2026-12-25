import { ChevronRight, Lock, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ButtonLink, Card, PageHeader, PinPad } from '../../components/ui'
import { rupees } from '../../lib/format'
import { DEMO_UID, type BankAccount } from '../account/ledger'
import { DEMO_UPI_PIN, hasPin } from '../account/practice'
import { bankOf, useAccount } from '../account/useAccount'
import { usePinCheck } from '../account/usePinCheck'
import { BankTile } from '../onboarding/LinkBankPage'

function AskPin({ account, uid, onOk }: { account: BankAccount; uid: string; onOk: () => void }) {
  const { t } = useTranslation()
  const pin = usePinCheck(uid, `upi.${account.id}`, onOk)
  return (
    <Card padding="lg" className="mx-auto flex w-full max-w-md flex-col gap-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <BankTile bank={bankOf(account.bankCode)} size="lg" />
        <h2 className="m-0 text-lg font-extrabold">{t('balance.enterPin', { bank: bankOf(account.bankCode).name, last4: account.last4 })}</h2>
        {pin.message ? (
          <p role="alert" className="m-0 text-sm font-semibold text-danger-600">
            {pin.message}
          </p>
        ) : null}
        {uid === DEMO_UID ? <p className="m-0 text-sm text-ink-muted">{t('upiPin.demo', { pin: DEMO_UPI_PIN })}</p> : null}
      </div>
      <PinPad length={6} value={pin.value} error={pin.wrong} onChange={pin.onChange} />
    </Card>
  )
}

/** Check balance: pick one of the linked accounts, enter its UPI PIN, see the balance. Nothing is shown before that. */
export function BalancePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { accounts, uid } = useAccount()
  const [asking, setAsking] = useState<string | null>(null)
  /** Shown until the person leaves this screen. */
  const [shown, setShown] = useState<string[]>([])
  const account = accounts.find((a) => a.id === asking)

  const open = (a: BankAccount) => {
    if (!uid) return
    if (!hasPin(uid, `upi.${a.id}`)) return void navigate(`/setup/upi-pin?account=${a.id}&next=/balance`)
    setAsking(a.id)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('balance.title')} subtitle={t('balance.body')} backTo="/" crumbs={[{ label: t('nav.home'), to: '/' }]} />
      {account && uid ? (
        <AskPin
          key={account.id}
          account={account}
          uid={uid}
          onOk={() => {
            setShown((s) => [...s, account.id])
            setAsking(null)
          }}
        />
      ) : (
        <>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {accounts.map((a) => {
              const visible = shown.includes(a.id)
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={visible}
                    onClick={() => open(a)}
                    className="card press flex w-full cursor-pointer items-center gap-3 border-0 p-4 text-left text-ink disabled:cursor-default"
                  >
                    <BankTile bank={bankOf(a.bankCode)} size="lg" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-bold">
                        {bankOf(a.bankCode).name} ••{a.last4}
                      </span>
                      <span className="truncate text-[13px] text-ink-muted">{a.upiId}</span>
                      {visible ? (
                        <span role="status" className="font-money pt-1 text-[28px] leading-none font-semibold">
                          {rupees(a.balance, { paise: true })}
                        </span>
                      ) : null}
                    </span>
                    {visible ? null : (
                      <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-blue-600">
                        {t('balance.check')}
                        <ChevronRight size={18} aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          <ButtonLink to="/setup/link-bank" variant="secondary" size="lg" icon={<Plus size={18} aria-hidden />}>
            {t('accounts.add')}
          </ButtonLink>
          <p className="m-0 flex items-center gap-2 text-[13px] text-ink-muted">
            <Lock size={14} aria-hidden className="shrink-0" />
            {t('balance.practice')}
          </p>
        </>
      )}
    </div>
  )
}
