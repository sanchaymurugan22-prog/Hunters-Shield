import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, PinPad } from '../../components/ui'

const LENGTH = 6

/** Choosing a new PIN: typed twice, so a typo cannot lock someone out. Used for the app PIN and each UPI PIN. */
export function NewPin({ title, body, children, button, onDone }: { title: string; body: string; children?: ReactNode; button: string; onDone: (pin: string) => Promise<void> }) {
  const { t } = useTranslation()
  const [first, setFirst] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [retry, setRetry] = useState(false)
  const [busy, setBusy] = useState(false)

  const confirming = first !== null
  const complete = pin.length === LENGTH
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
    <>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="m-0 text-[26px] font-extrabold">{confirming ? t('setPin.confirmTitle') : title}</h1>
        <p className="m-0 max-w-[320px] text-sm leading-[21px] text-ink-muted" aria-live="polite">
          {retry && !confirming ? <span className="font-semibold text-danger-600">{t('setPin.mismatch')}</span> : confirming ? t('setPin.confirmBody') : body}
        </p>
      </div>
      <PinPad
        length={LENGTH}
        value={pin}
        error={wrong}
        onChange={(v) => {
          if (!done && !wrong) setPin(v)
        }}
      />
      {children}
      <Button
        size="lg"
        block
        disabled={!done || busy}
        onClick={async () => {
          setBusy(true)
          await onDone(pin)
          setBusy(false)
        }}
      >
        {button}
      </Button>
    </>
  )
}
