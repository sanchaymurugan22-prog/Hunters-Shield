import { useSyncExternalStore } from 'react'
import type { Payment } from '../../lib/sample'

/**
 * Connected apps: the person's own Google Pay, PhonePe and other UPI IDs, so a payment can start here,
 * go through our check, and only then move to that app for the PIN. Practice only for now: no other app is opened.
 */
export const PAY_APPS = [
  { id: 'gpay', name: 'Google Pay', short: 'G', tone: 'from-[#2563eb] to-[#1e3a8a]', example: 'name@okhdfcbank' },
  { id: 'phonepe', name: 'PhonePe', short: 'P', tone: 'from-[#7c3aed] to-[#4c1d95]', example: 'name@ybl' },
  { id: 'paytm', name: 'Paytm', short: 'Pt', tone: 'from-[#0ea5e9] to-[#075985]', example: 'name@paytm' },
  { id: 'bhim', name: 'BHIM', short: 'B', tone: 'from-[#f97316] to-[#9a3412]', example: 'name@upi' },
  { id: 'amazon', name: 'Amazon Pay', short: 'A', tone: 'from-[#475569] to-[#0f172a]', example: 'name@apl' },
  { id: 'other', name: '', short: '+', tone: 'from-[#0f766e] to-[#134e4a]', example: 'name@bank' },
] as const
export type PayAppId = (typeof PAY_APPS)[number]['id']
export type Connected = Partial<Record<PayAppId, string>>

interface Store {
  upi: Connected
  /** Practice payments finished in another app: kept so the daily total to one person still counts them. */
  sent: Pick<Payment, 'upi' | 'amount' | 'at' | 'status'>[]
}

const key = (uid: string) => `hs.apps.${uid}`
const listeners = new Set<() => void>()
const cache = new Map<string, Store>()
const EMPTY: Store = { upi: {}, sent: [] }

function read(uid: string | null): Store {
  if (!uid) return EMPTY
  let value = cache.get(uid)
  if (!value) {
    try {
      value = { ...EMPTY, ...(JSON.parse(localStorage.getItem(key(uid)) ?? '{}') as Partial<Store>) }
    } catch {
      value = EMPTY
    }
    cache.set(uid, value)
  }
  return value
}

function write(uid: string, value: Store) {
  cache.set(uid, value)
  try {
    localStorage.setItem(key(uid), JSON.stringify(value))
  } catch {
    /* storage blocked: kept until the app closes */
  }
  listeners.forEach((l) => l())
}

export const connectApp = (uid: string, app: PayAppId, upi: string | null) => {
  const now = read(uid)
  const next = { ...now.upi }
  if (upi) next[app] = upi.trim().toLowerCase()
  else delete next[app]
  write(uid, { ...now, upi: next })
}

export const rememberSent = (uid: string, p: Store['sent'][number]) => write(uid, { ...read(uid), sent: [p, ...read(uid).sent].slice(0, 50) })

export function useApps(uid: string | null): Store {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => read(uid),
    () => read(uid),
  )
}
