import { useSyncExternalStore } from 'react'

/**
 * The app lock. "Unlocked" lives only in memory, so every time the app is closed and opened again
 * it asks for the app PIN or fingerprint. It also locks again after a while in the background.
 */
const AWAY_LIMIT = 60_000
let unlockedFor: string | null = null
let hiddenAt: number | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())

export function unlockApp(uid: string) {
  unlockedFor = uid
  tell()
}

export function lockApp() {
  unlockedFor = null
  tell()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now()
    else if (hiddenAt && Date.now() - hiddenAt > AWAY_LIMIT) lockApp()
  })
}

export function useUnlocked(uid: string) {
  const who = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => unlockedFor,
    () => unlockedFor,
  )
  return who === uid
}
