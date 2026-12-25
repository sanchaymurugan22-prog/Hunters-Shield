import { useSyncExternalStore } from 'react'
import { hasPin } from '../account/practice'

/**
 * Who is using the app on this device, and how far they got through setup.
 * Part A keeps this on the device only (sample sign-in). From step 13 it comes from Firebase Auth
 * and the person's profile in Firestore; this file is the one place that changes.
 */
export interface Session {
  /** Chosen on the language screen (or by the language switcher). */
  languageChosen: boolean
  signedIn: boolean
  /** About you, bank link and app PIN are done. */
  setupDone: boolean
  name?: string
  email?: string
  /** Firebase user id (cloud) or a device id (demo). */
  uid?: string
  mode?: 'cloud' | 'device'
  /** Email link opened. Device accounts are verified with a tap. */
  verified?: boolean
  /** Someone has logged in on this device before, so after logging out they start at the login screen. */
  returning?: boolean
}

const KEY = 'hs.session'
const EMPTY: Session = { languageChosen: false, signedIn: false, setupDone: false }
const listeners = new Set<() => void>()
let cached: Session | null = null

function read(): Session {
  if (cached) return cached
  try {
    cached = { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Session>) }
  } catch {
    cached = { ...EMPTY }
  }
  return cached
}

export function getSession(): Session {
  return read()
}

export function updateSession(change: Partial<Session>) {
  cached = { ...read(), ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(cached))
  } catch {
    // Storage blocked (private mode): the session lasts until the tab closes.
  }
  listeners.forEach((l) => l())
}

/** Log out: forget the person, keep their language. */
export function signOut() {
  updateSession({ returning: true, signedIn: false, setupDone: false, name: undefined, email: undefined, uid: undefined, mode: undefined, verified: undefined })
}

/** For tests: start from a clean device. */
export function resetSession(start: Partial<Session> = {}) {
  cached = null
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  if (Object.keys(start).length) updateSession(start)
  else listeners.forEach((l) => l())
}

export function useSession(): Session {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    read,
    read,
  )
}

/** Setup goes: app PIN, about you, bank account, UPI PIN. Someone who stopped halfway carries on from there. */
export const setupStep = (session: Session) => (hasPin(session.uid ?? 'demo') ? '/setup/about-you' : '/setup/pin')

/** Where someone should land when they open the app. */
export function homeFor(session: Session): string {
  if (!session.signedIn && session.returning) return '/login'
  if (!session.signedIn) return session.languageChosen ? '/welcome' : '/language'
  if (session.verified === false) return '/verify'
  if (!session.setupDone) return setupStep(session)
  return '/'
}
