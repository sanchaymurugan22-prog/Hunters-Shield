import { useSyncExternalStore } from 'react'
import type { Payment } from '../../lib/sample'
import type { MyCase } from './myCase'

/**
 * What the person has done with each complaint: the number the portal gave, or "not now".
 * It stays on this device. Nothing here, and nothing in the app, files a complaint without the person.
 */
export interface Filing {
  number?: string
  at: string
  later?: boolean
}

export const PORTAL = 'https://cybercrime.gov.in/'
/** The government's own list of cyber cell officers. Addresses change, so the app never guesses one. */
export const OFFICERS = 'https://cybercrime.gov.in/Webform/Crime_NodalGrivanceList.aspx'
/** example.com is kept for tests on the whole internet: mail sent here reaches nobody. */
export const TEST_ADDRESS = 'test@example.com'

const KEY = 'hs.filings'
const listeners = new Set<() => void>()
let raw: string | null = null
let cached: Record<string, Filing> = {}

function read(): Record<string, Filing> {
  let now: string | null = null
  try {
    now = localStorage.getItem(KEY)
    if (now !== raw) cached = JSON.parse(now ?? '{}') as Record<string, Filing>
  } catch {
    cached = {}
  }
  raw = now
  return cached
}

const keyFor = (uid: string | null | undefined, caseId: string) => `${uid ?? 'me'}|${caseId}`
/** A stopped payment is known by its time and receiver, so Home and the complaint page mean the same one. */
export const caseId = (c: Pick<MyCase, 'start' | 'upi'>) => `${c.start}|${c.upi}`

export function saveFiling(uid: string | null | undefined, id: string, change: Omit<Filing, 'at'>) {
  const next = { ...read(), [keyFor(uid, id)]: { ...read()[keyFor(uid, id)], ...change, at: new Date().toISOString() } }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage blocked: it lasts until the page closes */
  }
  cached = next
  raw = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l())
}

export function useFilings(uid: string | null | undefined) {
  const all = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), read, read)
  return (id: string): Filing | undefined => all[keyFor(uid, id)]
}

const TWO_DAYS = 2 * 86_400_000
/** The newest scam stopped in the last two days that still has no complaint number and was not put off. */
export function waitingCase(payments: readonly Payment[], filed: (id: string) => Filing | undefined, now: number): Payment | null {
  return (
    payments
      .filter((p) => p.status === 'stopped' && p.label === 'guardianStopped' && now - Date.parse(p.at) < TWO_DAYS)
      .sort((a, b) => b.at.localeCompare(a.at))
      .find((p) => {
        const f = filed(caseId({ start: p.at, upi: p.upi }))
        return !f?.number && !f?.later
      }) ?? null
  )
}

/** A link that opens the person's own email app with everything filled in. They press Send. */
export const mailLink = (to: string, subject: string, body: string) => `mailto:${encodeURIComponent(to.trim()).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
