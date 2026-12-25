import { UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui'
import { rupees } from '../../lib/format'
import { AskDialog } from './AskDialog'

/** Asked the first time someone pays a new person, whatever the amount. */
export function NewReceiverDialog({ name, upi, amount, onYes, onNo }: { name: string; upi: string; amount: number; onYes: () => void; onNo: () => void }) {
  const { t } = useTranslation()
  return (
    <AskDialog icon={<UserRound size={28} aria-hidden />} title={t('newReceiver.title')} body={t('newReceiver.body', { amount: rupees(amount) })} onClose={onNo}>
      <p className="m-0 -mt-2 flex flex-col rounded-2xl bg-surface-soft px-4 py-3">
        <strong className="break-all">{name}</strong>
        {name === upi ? null : <span className="text-[13px] break-all text-ink-muted">{upi}</span>}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" onClick={onNo}>
          {t('newReceiver.no')}
        </Button>
        <Button size="lg" onClick={onYes}>
          {t('newReceiver.yes')}
        </Button>
      </div>
    </AskDialog>
  )
}
