import { Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui'
import { AskDialog } from './AskDialog'

/** Website only: a browser can't see calls, so it asks. `likely` = the microphone is in use by something else. */
export function OnCallDialog({ likely, onYes, onNo, onClose }: { likely: boolean; onYes: () => void; onNo: () => void; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <AskDialog icon={<Phone size={28} aria-hidden />} title={t(likely ? 'onCall.likelyTitle' : 'onCall.title')} body={t('onCall.body')} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" onClick={onYes}>
          {t('onCall.yes')}
        </Button>
        <Button size="lg" onClick={onNo}>
          {t('onCall.no')}
        </Button>
      </div>
    </AskDialog>
  )
}
