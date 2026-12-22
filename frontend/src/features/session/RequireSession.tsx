import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { pendingInvite } from '../family/pendingInvite'
import { useSession } from './session'

/**
 * Screens for signed-in people only. Anyone else starts at the splash screen,
 * and someone who signed up but did not finish setup continues where they left off.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()
  if (!session.signedIn) return <Navigate to="/start" replace state={{ from: location.pathname }} />
  if (session.verified === false) return <Navigate to="/verify" replace />
  if (!session.setupDone) return <Navigate to="/setup/about-you" replace />
  // Someone who opened a family invite before signing in goes back to it now.
  const pending = pendingInvite()
  if (pending) return <Navigate to={`/join/${pending}`} replace />
  return children
}
