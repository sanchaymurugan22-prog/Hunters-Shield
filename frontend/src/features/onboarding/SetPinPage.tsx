import { Fingerprint } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { BackLink, StepProgress, Toggle } from '../../components/ui'
import { savePinHash } from '../account/practice'
import { canUseBiometric, forgetBiometric, turnOnBiometric } from '../session/biometric'
import { unlockApp } from '../session/lock'
import { getSession, useSession } from '../session/session'
import { NewPin } from './NewPin'

/**
 * The app lock, set right after the email is confirmed and asked every time the app is opened.
 * It is not the UPI PIN: each bank account gets its own.
 */
export function SetPinPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const session = useSession()
  const [available, setAvailable] = useState(false)
  const [biometric, setBiometric] = useState(true)
  useEffect(() => {
    void canUseBiometric().then(setAvailable)
  }, [])

  const finish = async (pin: string) => {
    const s = getSession()
    const uid = s.uid ?? 'demo'
    await savePinHash(uid, pin)
    forgetBiometric(uid)
    if (available && biometric) await turnOnBiometric(uid, s.name ?? '')
    unlockApp(uid)
    void navigate(s.setupDone ? '/' : '/setup/about-you', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      {session.setupDone ? null : (
        <div className="flex items-center gap-4 pr-[124px] lg:pr-0">
          <BackLink to="/verify" />
          <StepProgress step={3} total={5} />
        </div>
      )}
      <NewPin title={t('setPin.title')} body={t(session.setupDone ? 'setPin.bodyAgain' : 'setPin.body', { count: 6 })} button={t('setPin.finish')} onDone={finish}>
        {available ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface-soft px-4">
            <Fingerprint size={22} aria-hidden className="shrink-0 text-blue-600" />
            <div className="flex-1">
              <Toggle label={t('setPin.biometric')} checked={biometric} onChange={setBiometric} />
            </div>
          </div>
        ) : null}
      </NewPin>
    </div>
  )
}
