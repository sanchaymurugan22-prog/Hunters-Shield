import { useEffect } from 'react'
import { blockScamNumbers } from '../../lib/native'
import { SCAM_FROM, useScamList } from './community'

/** Android app only: keeps the phone's reject list in step with the numbers that enough people reported. */
export function ScamNumberSync() {
  const list = useScamList(100)
  useEffect(() => {
    if (list) void blockScamNumbers(list.filter((r) => r.type === 'phone' && r.count >= SCAM_FROM).map((r) => r.shown))
  }, [list])
  return null
}
