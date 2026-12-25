import { Fingerprint } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { Button, PinPad } from '../../components/ui'
import { forgetPin } from '../account/practice'
import { logOut } from '../account/sync'
import { usePinCheck } from '../account/usePinCheck'
import { askBiometric, forgetBiometric, hasBiometric } from './biometric'
import { unlockApp } from './lock'

/** Asked every time someone who is logged in opens the app again. */
export function LockScreen({ uid, name }: { uid: string; name?: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [bio] = useState(() => hasBiometric(uid))
  const pin = usePinCheck(uid, 'app', () => unlockApp(uid))

  const finger = async () => {
    if (await askBiometric(uid)) unlockApp(uid)
  }

  // The fingerprint question opens by itself, like in any payment app. If the browser wants a tap first, the button is there.
  useEffect(() => {
    if (!bio) return
    let live = true
    void askBiometric(uid).then((ok) => live && ok && unlockApp(uid))
    return () => {
      live = false
    }
  }, [bio, uid])

  // Forgot it: prove who you are with your password, then set a new one.
  const forgot = async () => {
    forgetPin(uid)
    forgetBiometric(uid)
    await logOut()
    void navigate('/login', { replace: true, state: { newPin: true } })
  }

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center gap-7 px-6 py-8">
      <div className="flex justify-center">
        <Brand />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="m-0 text-[26px] font-extrabold">{name ? t('lock.title', { name: name.split(' ')[0] }) : t('lock.titlePlain')}</h1>
        <p className="m-0 min-h-[21px] text-sm leading-[21px] text-ink-muted" aria-live="polite">
          {pin.message ? <span className="font-semibold text-danger-600">{pin.message}</span> : t(bio ? 'lock.bodyFinger' : 'lock.body')}
        </p>
      </div>
      <PinPad length={6} value={pin.value} error={pin.wrong} onChange={pin.onChange} />
      {bio ? (
        <Button variant="secondary" size="lg" block icon={<Fingerprint size={20} aria-hidden />} onClick={() => void finger()}>
          {t('lock.finger')}
        </Button>
      ) : null}
      <button type="button" onClick={() => void forgot()} className="cursor-pointer self-center border-0 bg-transparent p-3 text-sm font-semibold text-blue-600">
        {t('lock.forgot')}
      </button>
    </main>
  )
}
