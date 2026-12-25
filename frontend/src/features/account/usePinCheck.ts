import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { tryPin, waitLeft, type PinName } from './practice'

const LENGTH = 6

/** Typing a PIN on the keypad: checks it when complete, shakes if wrong, and makes people wait after too many tries. */
export function usePinCheck(uid: string, name: PinName, onOk: (pin: string) => void) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  const [left, setLeft] = useState<number | null>(null)
  const [wait, setWait] = useState(() => waitLeft(uid, name))
  const ok = useRef(onOk)
  useEffect(() => {
    ok.current = onOk
  })

  useEffect(() => {
    if (!wait) return
    const timer = setInterval(() => setWait(waitLeft(uid, name)), 1000)
    return () => clearInterval(timer)
  }, [wait, uid, name])

  const onChange = (v: string) => {
    if (wrong || wait || value.length === LENGTH) return
    setValue(v)
    if (v.length < LENGTH) return
    void tryPin(uid, v, name).then((r) => {
      if (r.ok) {
        setValue('')
        setLeft(null)
        return ok.current(v)
      }
      setWrong(true)
      setLeft(r.left)
      setWait(r.wait)
      setTimeout(() => {
        setWrong(false)
        setValue('')
      }, 600)
    })
  }

  const message = wait ? t('lock.wait', { seconds: wait }) : left !== null ? t('lock.wrong', { count: left }) : null
  return { value, onChange, wrong, message }
}
