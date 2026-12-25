import { checkInput } from '../../lib/guardrails'
import type { Payment } from '../../lib/sample'

/** From this amount every payment gets the voice check before the PIN, whoever it goes to. */
export const FULL_CHECK_FROM = 5000

const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

type Sent = Pick<Payment, 'upi' | 'amount' | 'at' | 'status'>

/** What already went to this person today, so a big payment can't slip through in small pieces. */
export function sentToday(history: readonly Sent[], upi: string, now: Date) {
  return history
    .filter((p) => (p.status === 'safe' || p.status === 'warned') && p.upi.toLowerCase() === upi.toLowerCase() && day(new Date(p.at)) === day(now))
    .reduce((sum, p) => sum + p.amount, 0)
}

export type CheckNeeded = 'light' | 'big' | 'split'

/** Which check this payment gets. Smart Limits can make the voice check start lower, never higher. */
export function checkNeeded(amount: number, sentAlready: number, ownLimit = FULL_CHECK_FROM): CheckNeeded {
  const from = Math.min(FULL_CHECK_FROM, ownLimit || FULL_CHECK_FROM)
  if (amount >= from) return 'big'
  return sentAlready > 0 && amount + sentAlready >= from ? 'split' : 'light'
}

export type NoteProblem = 'short' | 'secret' | 'distress'

/** Every payment needs a few real words about what it is for. */
export function noteProblem(note: string): NoteProblem | null {
  const n = checkInput(note)
  if (n === 'secret' || n === 'distress') return n
  // At least one real word: three letters (two in Indian scripts), and not the same letter again and again.
  const words = note.match(/[\p{L}\p{M}]+/gu) ?? []
  const real = words.some((w) => w.length >= (/^[a-z]+$/i.test(w) ? 3 : 2) && !/^(.)\1+$/iu.test(w))
  return real ? null : 'short'
}
