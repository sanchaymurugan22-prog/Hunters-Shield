import { useEffect, useState } from 'react'
import { localeFor } from '../../lib/format'
import { getSettings, updateSettings, useSettings } from './settings'

/** After a scam, no payment leaves for a day unless the person turns payments back on. */
const PAUSE_MS = 24 * 60 * 60 * 1000

export const isPaused = (now = Date.now()) => getSettings().pausedUntil > now
export const pausePayments = () => updateSettings({ pausedUntil: Date.now() + PAUSE_MS })
export const resumePayments = () => updateSettings({ pausedUntil: 0 })

/** True while payments are paused; turns false by itself when the day is over. */
export function useIsPaused() {
  const { pausedUntil } = useSettings()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  return pausedUntil > now
}

export const pausedUntilText = (until: number, language = 'en') =>
  new Date(until).toLocaleString(localeFor(language), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
