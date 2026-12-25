import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { pendingInvite } from '../family/pendingInvite'
import { DEMO_UID } from '../account/ledger'
import { hasPin } from '../account/practice'
import { useUnlocked } from './lock'
import { LockScreen } from './LockScreen'
import { setupStep, useSession } from './session'

/**
 * Screens for signed-in people only. Anyone else starts at the splash screen,
 * and someone who signed up but did not finish setup continues where they left off.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()
  const uid = session.uid ?? DEMO_UID
  const unlocked = useUnlocked(uid)
  if (!session.signedIn) return <Navigate to="/start" replace state={{ from: location.pathname }} />
  if (session.verified === false) return <Navigate to="/verify" replace />
  if (!session.setupDone) return <Navigate to={setupStep(session)} replace />
  // The ready-made demo account opens straight away. Everyone else unlocks the app each time they open it.
  if (uid !== DEMO_UID && !unlocked) {
    // A new phone, or an account from before the app lock: set the PIN now.
    if (!hasPin(uid)) return <Navigate to="/setup/pin" replace />
    return <LockScreen uid={uid} name={session.name} />
  }
  // Someone who opened a family invite before signing in goes back to it now.
  const pending = pendingInvite()
  if (pending) return <Navigate to={`/join/${pending}`} replace />
  return children
}
