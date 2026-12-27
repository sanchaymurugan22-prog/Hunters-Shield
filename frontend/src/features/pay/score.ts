import { modelIfReady, predict } from '../shield/ml'
import { levelFromScore, type ShieldLevel } from '../shield/score'
import { unusualness } from '../shield/unusual'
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
  /** The person's own past payments, newest first: what "normal" means for them. */
  history?: readonly { upi: string; amount: number; at: string; status: string }[]
  /** What they told us at sign-up about their usual payment size. */
  usualAmount?: number
  /** They work nights, so late payments are normal for them. */
  nightShift?: boolean
  /** Names or UPI IDs they marked as people they pay often (Smart limits). */
  trusted?: readonly string[]
  /** Name shown for the receiver, to match against the trusted list. */
  name?: string
  /** Reports from the Shared Scam List (step 19), added to the built-in list. */
  sharedReports?: number
  /** Money left in the account before this payment. */
  balance?: number
  /** Approving someone else's money request instead of sending. */
  collectRequest?: boolean
  /** The name inside the scanned QR code is not the bank's name for that UPI ID. */
  qrMismatch?: boolean
  /** SIM card changed in the last 3 days (Android app). */
  simRecent?: boolean
  /** Signed in on this device for less than a day. */
  newDevice?: boolean
  /** Smart Limits: the person wants a question for payments of this much or more to people they don't often pay. */
  checkAbove?: number
  /** Scam Scanner found a scam message on this phone in the last 30 minutes. */
  recentScamMessage?: boolean
}

/** The middle of a list of numbers. */
function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Learns what is normal from the person's own sent payments: who they pay and how much.
 * Fewer than 5 payments is too little to learn from, so the sign-up answer (or a general default) is used.
 */
export function personalBaseline(ctx: Pick<PaymentContext, 'history' | 'usualAmount' | 'upi'>) {
  const sent = (ctx.history ?? []).filter((p) => p.status === 'safe' || p.status === 'warned')
  const upi = ctx.upi.trim().toLowerCase()
  const timesPaid = sent.filter((p) => p.upi.toLowerCase() === upi).length
  const usual = sent.length >= 5 ? median(sent.slice(0, 30).map((p) => p.amount)) : (ctx.usualAmount ?? USUAL_PAYMENT)
  return { timesPaid, usual: Math.max(usual, 100) }
}

/** What is known about this payment, so the reasons can use real numbers. */
export interface PaymentFacts {
  amount: number
  /** Missing when we don't know it yet: too few payments and no answer at sign-up. */
  usual?: number
  timesPaid: number
  reports: number
  ageDays?: number
}

export interface ShieldResult {
  score: number
  /** Missing only in a payment saved by an older version of the app. */
  facts?: PaymentFacts
  /** The ML model's own score, when it was loaded. */
  ml?: number
  level: ShieldLevel
  /** Signs that raised the score, biggest first. */
  reasons: ScoreReason[]
  /** Signs that kept it low (shown in green). */
  good: string[]
  /** What the clear rules alone gave. */
  rules?: number
  /** A clear sign of a scam was seen (a report, a call, an official-sounding name…), not only an unusual payment. */
  scamSign?: boolean
  /** 1–100: how unlike this person's normal payments it is. */
  unusual?: number
  /** Explainable AI: how far each signal pushed the ML model up (+) or down (−), biggest first. */
  factors?: { signal: string; push: number }[]
}

/** At this point a payment to someone new is unlike 99 in 100 normal ones: worth one question. */
const VERY_UNUSUAL = 99

/** Words scammers put in their account names to look official. */
const OFFICIAL = /\b(rbi|safe|police|cbi|customs|court|kyc|refund|care|officer|govt|tax|lottery)\b|\.(safe|kyc|refund)/i

/** Names only the police, courts, RBI or the government would use. No real one collects money on a UPI ID like this. */
const AUTHORITY = /(^|[^a-z])(rbi|police|cbi|customs|court|kyc|govt|narcotics|incometax|income tax)([^a-z]|$)/i

/** Reasons that point to a scammer, not just to a payment that is new or bigger than usual. */
export const SCAM_SIGNS = new Set(['reportedUpi', 'reportedCall', 'screenSharing', 'simChanged', 'collectRequest', 'qrMismatch', 'scamMessage', 'newUpiId', 'authorityName'])
/** Most money lost to UPI fraud goes in payments above this, so a big one to a new receiver still gets a talk with Guardian. */
const BIG_PAYMENT = 10_000
/** Being on a call is the only sign: always asked about, but never called a sure scam. */
const CALL_ONLY_MAX = 84
const callOnly = (reasons: ScoreReason[]) => reasons.filter((r) => SCAM_SIGNS.has(r.key)).every((r) => r.key === 'reportedCall')
const UNUSUAL_ONLY_MAX = 69
const BIG_UNUSUAL_MAX = 74

/** The 19 signals for the ML model, in the model's order (see ML System/hunter_ml/features.py). */
export function featuresFor(ctx: PaymentContext): number[] {
  const { timesPaid, usual } = personalBaseline(ctx)
  const now = ctx.at.getTime()
  const sent = (ctx.history ?? []).filter((p) => p.status === 'safe' || p.status === 'warned')
  const lastHour = sent.filter((p) => now - new Date(p.at).getTime() < 3_600_000 && now >= new Date(p.at).getTime())
  const upi = ctx.upi.trim().toLowerCase()
  const today = sent.filter((p) => new Date(p.at).toDateString() === ctx.at.toDateString()).reduce((s, p) => s + p.amount, 0)
  const known = UPI_REGISTRY[upi]
  const reports = (known?.reports ?? 0) + (ctx.sharedReports ?? 0)
  const hour = hourInIndia(ctx.at)
  const night = hour >= 23 || hour < 6
  const amount = Math.max(ctx.amount, 1)
  return [
    amount / usual,
    Math.log10(amount),
    ctx.nightShift ? Number(hour >= 11 && hour < 16) : Number(night),
    Math.min(timesPaid || (findContact(upi)?.timesPaid ?? 0), 20),
    Math.log1p(known?.ageDays ?? (timesPaid ? 900 : 365)),
    Math.min(reports, 20),
    Number(!!ctx.onUnknownCall),
    Number(!!ctx.screenSharing),
    Number(!!ctx.simRecent),
    lastHour.length,
    ctx.balance ? Math.min(amount / ctx.balance, 1) : 0.05,
    Number(amount >= 1000 && amount % 1000 === 0),
    Number(!!ctx.collectRequest),
    Number(!!ctx.qrMismatch),
    Number(!!ctx.newDevice),
    Number(OFFICIAL.test(`${upi} ${ctx.name ?? ''}`)),
    lastHour.filter((p) => p.upi.toLowerCase() === upi).length,
    (today + amount) / (usual * 3),
    Number(!!ctx.recentScamMessage),
  ]
}

/** Which reason to show for a signal the ML model weighed heavily. */
const ML_REASON: Record<string, string> = {
  unusual_hour: 'lateNight',
  upi_age_log: 'newUpiId',
  reports: 'reportedUpi',
  on_call: 'reportedCall',
  screen_share: 'screenSharing',
  sim_recent: 'simChanged',
  payments_last_hour: 'manyPayments',
  balance_fraction: 'bigShareOfBalance',
  round_amount: 'roundAmount',
  collect_request: 'collectRequest',
  qr_mismatch: 'qrMismatch',
  new_device: 'newDevice',
  payee_keyword: 'officialName',
  same_payee_hour: 'splitPayments',
  day_spent_ratio: 'bigDay',
  recent_scam_message: 'scamMessage',
}

const hourInIndia = (d: Date) => Number(d.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }))

/**
 * The Shield Score, 0 (clearly safe) to 100 (almost certainly a scam), with the reasons.
 * Part A uses these clear rules so every screen can be shown; from steps 15–16 the backend's
 * rules and ML models produce the same shape, so the screens do not change.
 */
export function scorePayment(ctx: PaymentContext): ShieldResult {
  const upi = ctx.upi.trim().toLowerCase()
  const listed = findContact(upi)
  const { timesPaid, usual } = personalBaseline(ctx)
  const markedTrusted = (ctx.trusted ?? []).some((t) => {
    const k = t.trim().toLowerCase()
    return k === upi || (ctx.name ? k === ctx.name.trim().toLowerCase() || k.startsWith(`${ctx.name.trim().toLowerCase()} (`) : false)
  })
  // Own history wins over the sample contact list: 3+ payments make someone trusted.
  const trust = markedTrusted || timesPaid >= 3 ? 'trusted' : timesPaid > 0 ? 'paidOnce' : (listed?.trust ?? 'new')
  const contact = { trust }
  const known = UPI_REGISTRY[upi]
  const reports = (known?.reports ?? 0) + (ctx.sharedReports ?? 0)
  const record = known || reports ? { ageDays: known?.ageDays ?? 365, reports } : undefined
  const sentCount = (ctx.history ?? []).filter((p) => p.status === 'safe' || p.status === 'warned').length
  const facts: PaymentFacts = {
    amount: ctx.amount,
    usual: sentCount >= 5 || ctx.usualAmount ? usual : undefined,
    timesPaid: timesPaid || (listed?.timesPaid ?? 0),
    reports,
    ageDays: known?.ageDays,
  }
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
    const ratio = ctx.amount / usual
    if (ratio >= 5) reasons.push({ key: 'unusualAmount', points: 21 })
    else if (ratio >= 2) reasons.push({ key: 'amountAboveUsual', points: 12 })
    else good.push('normalAmount')
  }

  const authority = contact.trust !== 'trusted' && AUTHORITY.test(`${upi} ${ctx.name ?? ''}`)
  if (authority) reasons.push({ key: 'authorityName', points: 31 })

  const hour = hourInIndia(ctx.at)
  if (!ctx.nightShift && (hour >= 23 || hour < 5)) reasons.push({ key: 'lateNight', points: 20 })

  if (ctx.onUnknownCall) reasons.push({ key: 'reportedCall', points: 32 })
  else good.push('noCall')
  if (ctx.screenSharing) reasons.push({ key: 'screenSharing', points: 20 })
  else good.push('noScreenShare')

  if (contact?.trust === 'trusted') base = 0
  // Clear signals the rules don't weigh on their own.
  if (ctx.collectRequest) reasons.push({ key: 'collectRequest', points: 22 })
  if (ctx.qrMismatch) reasons.push({ key: 'qrMismatch', points: 26 })
  if (ctx.simRecent) reasons.push({ key: 'simChanged', points: 24 })
  if (ctx.recentScamMessage) reasons.push({ key: 'scamMessage', points: 16 })

  // The person's own limit always gets its question, whatever the rules and the model think.
  const overLimit = !!ctx.checkAbove && ctx.amount >= ctx.checkAbove && contact.trust !== 'trusted'
  if (overLimit) reasons.push({ key: 'overYourLimit', points: 0 })
  const atLeastAsk = (score: number) => (overLimit ? Math.max(score, 40) : score)

  const rules = Math.min(99, Math.max(1, base + reasons.reduce((s, r) => s + r.points, 0) + (contact?.trust === 'trusted' ? 6 : 0)))

  // The ML model, once loaded, gives its own judgement; the two are averaged so neither alone decides,
  // and a very sure "scam" from either side always reaches red.
  const model = modelIfReady()
  if (!model || ctx.amount <= 0) {
    reasons.sort((a, b) => b.points - a.points)
    const scamSign = reasons.some((r) => SCAM_SIGNS.has(r.key))
    const score = atLeastAsk(scamSign ? (callOnly(reasons) ? Math.min(rules, CALL_ONLY_MAX) : rules) : Math.min(rules, ctx.amount >= BIG_PAYMENT ? BIG_UNUSUAL_MAX : UNUSUAL_ONLY_MAX))
    return { score, facts, rules, level: levelFromScore(score), reasons, good, scamSign }
  }
  const signals = featuresFor(ctx)
  const ml = predict(model, signals)
  let score = Math.round((rules + ml.score) / 2)
  // Being new and bigger than usual is not proof of a scam: without one clear sign, the score stays below the
  // scams, and only a big payment is held for Guardian's questions.
  const scamSign = reasons.some((r) => SCAM_SIGNS.has(r.key))
  if (Math.max(rules, ml.score) >= 90) {
    if (scamSign) score = Math.max(score, callOnly(reasons) ? 70 : 85)
    else if (ctx.amount >= BIG_PAYMENT) score = Math.max(score, 70)
  }
  if (scamSign && callOnly(reasons)) score = Math.min(score, CALL_ONLY_MAX)
  if (!scamSign) score = Math.min(score, ctx.amount >= BIG_PAYMENT ? BIG_UNUSUAL_MAX : UNUSUAL_ONLY_MAX)
  score = atLeastAsk(Math.min(99, Math.max(1, score)))
  // The unusual-behaviour detector may ask one question about a payment to someone new. It never stops one alone.
  const unusual = unusualness(signals, model.features)
  if (unusual !== undefined && unusual >= VERY_UNUSUAL && contact.trust === 'new') {
    score = Math.max(score, 40)
    reasons.push({ key: 'unlikeYou', points: 10 })
  }
  for (const [feature, weight] of Object.entries(ml.contributions)) {
    const key = ML_REASON[feature]
    if (key && weight > 0.4 && !(key === 'officialName' && authority) && !reasons.some((r) => r.key === key)) reasons.push({ key, points: Math.round(weight * 6) })
  }
  reasons.sort((a, b) => b.points - a.points)
  const factors = Object.entries(ml.contributions)
    .map(([signal, push]) => ({ signal, push: Math.round(push * 100) / 100 }))
    .filter((f) => Math.abs(f.push) >= 0.15)
    .sort((a, b) => Math.abs(b.push) - Math.abs(a.push))
    .slice(0, 7)
  return { score, facts, ml: ml.score, rules, unusual, factors, level: levelFromScore(score), reasons, good, scamSign }
}
