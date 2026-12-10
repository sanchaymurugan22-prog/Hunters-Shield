/**
 * Shield Score levels. 0 = clearly safe, 100 = almost certainly a scam.
 * Thresholds match the designs: 8 = Green, 46 = Amber, 94 = Red.
 */
export type ShieldLevel = 'green' | 'amber' | 'red'

export const AMBER_FROM = 40
export const RED_FROM = 70

export function levelFromScore(score: number): ShieldLevel {
  if (!Number.isFinite(score)) throw new RangeError('Shield Score must be a number')
  const clamped = Math.min(100, Math.max(0, score))
  if (clamped >= RED_FROM) return 'red'
  if (clamped >= AMBER_FROM) return 'amber'
  return 'green'
}

/** What the app does at each level. */
export const LEVEL_ACTION: Record<ShieldLevel, 'allow' | 'ask' | 'hold'> = {
  green: 'allow',
  amber: 'ask',
  red: 'hold',
}
