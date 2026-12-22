import { Fingerprint } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { BackLink, Button, PinPad, Toggle } from '../../components/ui'
import { saveProfile } from '../account/ledger'
import { savePinHash } from '../account/practice'
import { getSession, updateSession } from '../session/session'

const APP_PIN_LENGTH = 6

/**
 * The app lock: asked twice so a typo cannot lock someone out.
 * It is not the UPI PIN, which only ever goes into the bank's own secure screen.
 */
export function SetPinPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [first, setFirst] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [retry, setRetry] = useState(false)
  const [biometric, setBiometric] = useState(true)

  const confirming = first !== null
  const complete = pin.length === APP_PIN_LENGTH
  const done = confirming && complete && pin === first
  const wrong = confirming && complete && pin !== first

  // After a short pause: move from "set" to "confirm", or start again if the two did not match.
  useEffect(() => {
    if (!complete || done) return
    const timer = setTimeout(
      () => {
        setFirst(confirming ? null : pin)
        setRetry(wrong)
        setPin('')
      },
      wrong ? 600 : 250,
    )
    return () => clearTimeout(timer)
  }, [complete, done, confirming, wrong, pin])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <BackLink to="/setup/link-bank" />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="m-0 text-[26px] font-extrabold">{confirming ? t('setPin.confirmTitle') : t('setPin.title')}</h1>
        <p className="m-0 max-w-[300px] text-sm leading-[21px] text-ink-muted" aria-live="polite">
          {retry && !confirming ? (
            <span className="font-semibold text-danger-600">{t('setPin.mismatch')}</span>
          ) : confirming ? (
            t('setPin.confirmBody')
          ) : (
            t('setPin.body', { count: APP_PIN_LENGTH })
          )}
        </p>
      </div>

      <PinPad
        length={APP_PIN_LENGTH}
        value={pin}
        error={wrong}
        onChange={(v) => {
          if (!done && !wrong) setPin(v)
        }}
      />

      <div className="flex items-center gap-3 rounded-2xl bg-surface-soft px-4">
        <Fingerprint size={22} aria-hidden className="shrink-0 text-blue-600" />
        <div className="flex-1">
          <Toggle label={t('setPin.biometric')} checked={biometric} onChange={setBiometric} />
        </div>
      </div>

      <Button
        size="lg"
        block
        disabled={!done}
        onClick={async () => {
          await savePinHash(getSession().uid ?? 'demo', pin)
          await saveProfile({ setupDone: true }).catch(() => {})
          updateSession({ setupDone: true })
          void navigate('/', { replace: true })
        }}
      >
        {t('setPin.finish')}
      </Button>
    </div>
  )
}
