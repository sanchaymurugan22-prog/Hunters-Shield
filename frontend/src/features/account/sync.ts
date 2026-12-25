import { getSession, signOut as forgetSession, updateSession } from '../session/session'
import { getAuthClient, setDemoMode, type AuthUser } from './auth'
import { lockApp } from '../session/lock'
import { DEMO_UID, getLedger, openLedger, resetLedger } from './ledger'

/**
 * Keeps three things in step: who Firebase (or the device) says is signed in,
 * the session the screens route on, and the ledger they read.
 */
let started = false
let unsubscribe: (() => void) | null = null

function subscribe() {
  unsubscribe?.()
  const client = getAuthClient()
  unsubscribe = client.onChange((u) => apply(u, client.mode))
}

function apply(user: AuthUser | null, mode: 'cloud' | 'device') {
  if (!user) {
    if (mode === 'cloud' && getSession().mode === 'cloud') forgetSession()
    openLedger(null, mode)
    return
  }
  updateSession({ signedIn: true, uid: user.uid, mode, name: user.name || getSession().name, email: user.email, verified: user.verified })
  if (getLedger().uid !== user.uid) openLedger(user.uid, mode, { name: user.name, email: user.email })
}

export function startAccountSync() {
  if (started) return
  started = true
  subscribe()
  if (getAuthClient().mode === 'device') {
    const s = getSession()
    if (s.signedIn) openLedger(s.uid ?? DEMO_UID, 'device', { name: s.name ?? '', email: s.email ?? '' })
  }
}

/** Called after sign-in or sign-up screens succeed. */
export function signedIn(user: AuthUser) {
  apply(user, getAuthClient().mode)
}

/** Open the ready-made demo account on this device: no sign-up, nothing sent anywhere. */
export function startDemo() {
  setDemoMode(true)
  subscribe()
  updateSession({ languageChosen: true, signedIn: true, setupDone: true, verified: true, uid: DEMO_UID, mode: 'device', name: 'Meena Raghavan', email: 'meena.r@email.com' })
  openLedger(DEMO_UID, 'device')
}

export async function logOut() {
  await getAuthClient()
    .logOut()
    .catch(() => {})
  setDemoMode(false)
  forgetSession()
  lockApp()
  resetLedger()
  subscribe()
}

/** Keeps the session's setup flag in step with the saved profile. */
export function markSetupDone() {
  updateSession({ setupDone: true })
}
