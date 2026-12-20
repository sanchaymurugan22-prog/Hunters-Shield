import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useSession } from './session'

/**
 * Screens for signed-in people only. Anyone else starts at the splash screen,
 * and someone who signed up but did not finish setup continues where they left off.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const session = useSession()
  const location = useLocation()
  if (!session.signedIn) return <Navigate to="/start" replace state={{ from: location.pathname }} />
  if (!session.setupDone) return <Navigate to="/setup/about-you" replace />
  return children
}
