import { useSyncExternalStore } from 'react'

/**
 * The person's protection choices. Safe defaults are on from the start.
 * Kept on this device in Part A; from step 15 they sync to Firestore.
 */
export interface Settings {
  guardian: boolean
  holdCalls: boolean
  /** The written complaint opens by itself after a scam is stopped or reported. The person still sends it. */
  openComplaint: boolean
  askLevel: 'less' | 'balanced' | 'more'
  coolingTime: boolean
  bigText: boolean
  fingerprint: boolean
  shareSignals: boolean
  checkAbove: number
  dailyUsual: number
  nightShift: boolean
  trusted: string[]
  /** Payments are paused until this time (ms). 0 = not paused. */
  pausedUntil: number
}

export const DEFAULT_SETTINGS: Settings = {
  guardian: true,
  holdCalls: true,
  openComplaint: true,
  askLevel: 'balanced',
  coolingTime: true,
  bigText: false,
  fingerprint: true,
  shareSignals: true,
  checkAbove: 5000,
  dailyUsual: 3000,
  nightShift: false,
  trusted: ['Arjun (son)', 'Anna Stores', 'Ravi Kumar', 'TNEB bill'],
  pausedUntil: 0,
}

const KEY = 'hs.settings'
const listeners = new Set<() => void>()
let cached: Settings | null = null

function read(): Settings {
  if (cached) return cached
  try {
    cached = { ...DEFAULT_SETTINGS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    cached = { ...DEFAULT_SETTINGS }
  }
  return cached
}

export function getSettings() {
  return read()
}

export function updateSettings(change: Partial<Settings>) {
  cached = { ...read(), ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(cached))
  } catch {
    /* storage blocked */
  }
  document.documentElement.classList.toggle('big-text', cached.bigText)
  listeners.forEach((l) => l())
}

export function resetSettings() {
  cached = null
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  document.documentElement.classList.remove('big-text')
  listeners.forEach((l) => l())
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    read,
    read,
  )
}

/** Apply saved display choices when the app starts. */
export function applySavedSettings() {
  document.documentElement.classList.toggle('big-text', read().bigText)
}
