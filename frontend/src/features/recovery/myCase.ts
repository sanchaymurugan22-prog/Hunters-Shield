import type { Payment } from '../../lib/sample'
import { getSession } from '../session/session'
import { CASE } from '../family/data'
import { readPayment } from '../pay/draft'
import { DEMO_UID } from '../account/ledger'

export const NOW = Date.now()

export const isDemo = () => {
  const s = getSession()
  return (s.mode ?? 'device') === 'device' && (s.uid ?? DEMO_UID) === DEMO_UID
}

/** The demo's lost payment: someone pretending to buy a sofa on OLX, 12 minutes ago. */
const OLX: Payment = { id: 'olx', name: 'olx.buyer.pay@okhdfc', upi: 'olx.buyer.pay@okhdfc', amount: 12000, at: new Date(NOW - 12 * 60_000).toISOString(), status: 'safe' }

/** Payments that left the account, newest first, to pick the scam from. The demo adds its story on top. */
export function lostPayments(all: readonly Payment[]): Payment[] {
  const sent = all.filter((p) => p.status === 'safe' || p.status === 'warned').slice(0, 4)
  return isDemo() ? [OLX, ...sent].slice(0, 4) : sent
}

export interface MyCase {
  /** 'arrest' = the acted-out fake CBI call; 'stopped' = a payment stopped in time; 'paid' = money already sent; 'report' = a scammer the person reported. */
  kind: 'arrest' | 'stopped' | 'paid' | 'report'
  amount: number
  upi: string
  name: string
  start: string
  end?: string
  onCall: boolean
  caller?: string
  ref?: string
  said: string[]
  sample: boolean
}

/** The last report, kept until the tab closes, so its complaint can be written at once. `amount` is 0: no payment was made. */
const REPORT = 'hs.reportCase'
export function saveReportCase(what: string, story: string) {
  const said = story.trim().slice(0, 400)
  const it: MyCase = { kind: 'report', amount: 0, upi: what.trim().slice(0, 120), name: '', start: new Date().toISOString(), onCall: false, said: said ? [said] : [], sample: false }
  try {
    sessionStorage.setItem(REPORT, JSON.stringify(it))
  } catch {
    /* storage blocked: the person can still pick a payment in Recovery */
  }
}
export function readReportCase(): MyCase | null {
  try {
    return JSON.parse(sessionStorage.getItem(REPORT) ?? 'null') as MyCase | null
  } catch {
    return null
  }
}

/** The case the complaint is about: the payment picked in Recovery, or else the newest scam that was stopped. */
export function findCase(all: readonly Payment[], paymentId?: string | null): MyCase | null {
  const stopped = all.filter((p) => p.status === 'stopped').sort((a, b) => b.at.localeCompare(a.at))[0]
  // The newest stopped one goes on below, where the phone still remembers the call and the answers.
  if (paymentId && paymentId !== stopped?.id) {
    const p = lostPayments(all).find((x) => x.id === paymentId) ?? all.find((x) => x.id === paymentId)
    if (p) return { kind: p.status === 'stopped' ? 'stopped' : 'paid', amount: p.amount, upi: p.upi, name: p.name, start: p.at, onCall: false, ref: p.ref, said: [], sample: false }
  }
  if (!stopped) return null
  if (isDemo() && stopped.upi === CASE.upi && stopped.at === CASE.end)
    return { kind: 'arrest', amount: CASE.amount, upi: CASE.upi, name: stopped.name, start: CASE.start, end: CASE.end, onCall: true, caller: CASE.caller, said: [], sample: true }
  // The payment screens keep a little more about the newest one: who called and what the person said.
  const draft = readPayment()
  const same = draft?.at === stopped.at ? draft : null
  const onCall = !!same?.onCall || !!stopped.reasons?.some((r) => r.key === 'reportedCall')
  return {
    kind: same?.caller === CASE.caller && stopped.upi === CASE.upi ? 'arrest' : 'stopped',
    amount: stopped.amount,
    upi: stopped.upi,
    name: stopped.name,
    start: stopped.at,
    onCall,
    caller: same?.onCall ? same.caller : undefined,
    said: same?.said ?? [],
    sample: false,
  }
}
