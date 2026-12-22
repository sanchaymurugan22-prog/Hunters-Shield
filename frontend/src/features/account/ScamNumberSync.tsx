import { useEffect } from 'react'
import { blockScamNumbers } from '../../lib/native'
import { useScamList } from './community'

/** Android app only: keeps the phone's reject list in step with reported scam numbers. */
export function ScamNumberSync() {
  const list = useScamList(100)
  useEffect(() => {
    if (list) void blockScamNumbers(list.filter((r) => r.type === 'phone').map((r) => r.shown))
  }, [list])
  return null
}
