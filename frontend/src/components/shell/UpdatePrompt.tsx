import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../ui'

/**
 * When a new version of the app has been downloaded in the background, ask before
 * switching to it, so nobody is interrupted in the middle of a payment.
 */
export function UpdatePrompt() {
  const { t } = useTranslation()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div
      role="status"
      className="card fixed inset-x-4 bottom-28 z-50 mx-auto flex max-w-md items-center gap-3 p-4 lg:bottom-6"
    >
      <RefreshCw size={20} aria-hidden className="shrink-0 text-blue-600" />
      <span className="flex-1 text-sm font-semibold">{t('shell.updateReady')}</span>
      <Button variant="ghost" onClick={() => setNeedRefresh(false)}>
        {t('shell.later')}
      </Button>
      <Button onClick={() => void updateServiceWorker(true)}>{t('shell.update')}</Button>
    </div>
  )
}
