import { levelFromScore, type ShieldLevel } from '../shield/score'
import { findContact, UPI_REGISTRY, USUAL_PAYMENT, type ScoreReason } from '../../lib/sample'

/** What is known at the moment someone is about to pay. */
export interface PaymentContext {
  upi: string
  amount: number
  /** Local time of the payment (India time). */
  at: Date
  /** On a phone call with an unknown number right now (Android app, step 24). */
  onUnknownCall?: boolean
  /** A screen-sharing or remote-control app is open. */
  screenSharing?: boolean
}

export interface ShieldResult {
  score: number
  level: ShieldLevel
  /** Signs that raised the score, biggest first. */
  reasons: ScoreReason[]
  /** Signs that kept it low (shown in green). */
  good: string[]
}

const hourInIndia = (d: Date) => Number(d.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }))

/**
 * The Shield Score, 0 (clearly safe) to 100 (almost certainly a scam), with the reasons.
 * Part A uses these clear rules so every screen can be shown; from steps 15–16 the backend's
 * rules and ML models produce the same shape, so the screens do not change.
 */
export function scorePayment(ctx: PaymentContext): ShieldResult {
  const upi = ctx.upi.trim().toLowerCase()
  const contact = findContact(upi)
  const record = UPI_REGISTRY[upi]
  const reasons: ScoreReason[] = []
  const good: string[] = []
  let base = 2

  if (contact?.trust === 'trusted') good.push('paidBefore')
  else if (contact?.trust === 'paidOnce') reasons.push({ key: 'firstTimeReceiver', points: 24 })
  else reasons.push({ key: 'newReceiver', points: 18 })

  if (record?.reports) reasons.push({ key: 'reportedUpi', points: Math.min(40, 18 + record.reports * 6) })
  else good.push('noReports')
  if (record && record.ageDays < 30) reasons.push({ key: 'newUpiId', points: 12 })

  if (ctx.amount > 0) {
    const ratio = ctx.amount / USUAL_PAYMENT
    if (ratio >= 5) reasons.push({ key: 'unusualAmount', points: 21 })
    else if (ratio >= 2) reasons.push({ key: 'amountAboveUsual', points: 12 })
    else good.push('normalAmount')
  }

  const hour = hourInIndia(ctx.at)
  if (hour >= 23 || hour < 5) reasons.push({ key: 'lateNight', points: 20 })

  if (ctx.onUnknownCall) reasons.push({ key: 'reportedCall', points: 32 })
  else good.push('noCall')
  if (ctx.screenSharing) reasons.push({ key: 'screenSharing', points: 20 })
  else good.push('noScreenShare')

  if (contact?.trust === 'trusted') base = 0
  reasons.sort((a, b) => b.points - a.points)
  const score = Math.min(99, Math.max(1, base + reasons.reduce((s, r) => s + r.points, 0) + (contact?.trust === 'trusted' ? 6 : 0)))
  return { score, level: levelFromScore(score), reasons, good }
}
