import { Keyboard, PhoneOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui'
import { microphone } from './call'

/** phone: we can cut it. internet: WhatsApp or video, only the person can. told: the website, where the person told us. */
export type CallKind = 'phone' | 'internet' | 'told'

/**
 * "Cut the call and check": scammers stay on the line and tell people what to press and what to say.
 * The check starts by itself as soon as the call is over.
 */
export function CallGate({ kind, onCut, onOver, onType, onCancel }: { kind: CallKind; onCut: () => Promise<boolean>; onOver: () => void; onType: () => void; onCancel: () => void }) {
  const { t } = useTranslation()
  const [refused, setRefused] = useState(false)
  const [still, setStill] = useState(false)
  const away = useRef(false)
  const over = useRef(onOver)
  useEffect(() => {
    over.current = onOver
  })

  // Website: they leave to cut the call and come back. If the microphone works again, the call is over.
  useEffect(() => {
    if (kind !== 'told') return
    const look = () => {
      if (document.visibilityState === 'hidden') away.current = true
      else if (away.current) void microphone().then((m) => m === 'free' && over.current())
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [kind])

  const cut = async () => {
    if (!(await onCut())) setRefused(true)
  }
  const done = async () => {
    // One gentle "are you sure" if the microphone is still taken; after that the person decides.
    if (!still && (await microphone()) === 'taken') return setStill(true)
    onOver()
  }

  return (
    <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 text-ink">
      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-xl leading-7 font-extrabold">{t('onCall.gateTitle')}</h2>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('onCall.gateBody')}</p>
      </div>
      {refused || still ? (
        <p role="alert" className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-sm leading-[21px] font-semibold">
          {t(still ? 'onCall.still' : 'onCall.refused')}
        </p>
      ) : kind === 'phone' ? null : (
        <p className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-sm leading-[21px] font-semibold">{t(kind === 'internet' ? 'onCall.cutInternet' : 'onCall.cutTold')}</p>
      )}
      {kind === 'phone' && !refused ? (
        <Button size="lg" variant="danger" block icon={<PhoneOff size={20} aria-hidden />} onClick={() => void cut()}>
          {t('onCall.cut')}
        </Button>
      ) : null}
      {kind === 'told' ? (
        <Button size="lg" block icon={<PhoneOff size={20} aria-hidden />} onClick={() => void done()}>
          {t('onCall.done')}
        </Button>
      ) : null}
      <Button variant="secondary" size="lg" block icon={<X size={20} aria-hidden />} onClick={onCancel}>
        {t('guardian.cancel')}
      </Button>
      <button type="button" onClick={onType} className="inline-flex cursor-pointer items-center justify-center gap-2 border-0 bg-transparent p-2 text-sm font-semibold text-ink-muted underline">
        <Keyboard size={16} aria-hidden />
        {t('onCall.typeInstead')}
      </button>
    </section>
  )
}
