import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import { getFirebase } from '../../lib/firebase'
import { isPaused } from '../settings/pause'
import { getSession } from '../session/session'
import { PAYMENTS, SAMPLE_BALANCE, SAMPLE_UPI_ID, SAMPLE_USER, type Payment, type ScoreReason } from '../../lib/sample'

/**
 * The person's practice bank account: profile, balance and payments.
 * Practice money only: no real bank is touched until a licensed UPI partner is connected (see docs).
 * Cloud mode keeps it in Firestore, where security rules check every change to the balance;
 * device mode keeps it in this browser.
 */
export interface Profile {
  name: string
  email: string
  mobile?: string
  bankCode?: string
  last4?: string
  upiId?: string
  usualAmount?: number
  setupDone: boolean
}

/** One practice bank account. The first one linked is the main account; its id is always `main`. */
export interface BankAccount {
  id: string
  bankCode: string
  last4: string
  upiId: string
  /** Rupees, with paise as decimals. */
  balance: number
}

export interface LedgerState {
  ready: boolean
  uid: string | null
  profile: Profile | null
  /** Money in the main account. Rupees, with paise as decimals. */
  balance: number
  /** Accounts linked after the first one, one per bank. */
  more: BankAccount[]
  payments: Payment[]
}

export const MAIN = 'main'

/** Every linked account, the main one first. */
export function accountsOf(s: LedgerState): BankAccount[] {
  const p = s.profile
  if (!p?.bankCode || !p.last4) return s.more
  return [{ id: MAIN, bankCode: p.bankCode, last4: p.last4, upiId: p.upiId ?? '', balance: s.balance }, ...s.more]
}

/** Every new practice account starts with this much pretend money. */
export const STARTING_BALANCE = 50000

const EMPTY: LedgerState = { ready: false, uid: null, profile: null, balance: 0, more: [], payments: [] }
let state: LedgerState = EMPTY
const listeners = new Set<() => void>()
let stopCloud: Unsubscribe[] = []

function emit(next: Partial<LedgerState>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

/**
 * A device-mode person who is already signed in (after a refresh, or in tests) gets their
 * ledger loaded on first read, without waiting for an effect.
 */
function ensureOpen() {
  if (state.uid !== null) return
  const s = getSession()
  if (!s.signedIn || (s.mode ?? 'device') !== 'device') return
  const uid = s.uid ?? DEMO_UID
  const data = readDevice(uid) ?? (uid === DEMO_UID ? demoLedger() : null)
  if (!data) return
  mode = 'device'
  state = { ready: true, uid, profile: data.profile, balance: data.balance, more: data.more ?? [], payments: data.payments }
}

export function useLedger(): LedgerState {
  ensureOpen()
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
    () => state,
  )
}

export function getLedger() {
  ensureOpen()
  return state
}

// ---------- device mode ----------

const deviceKey = (uid: string) => `hs.ledger.${uid}`

interface DeviceLedger {
  profile: Profile
  balance: number
  more?: BankAccount[]
  payments: Payment[]
}

function readDevice(uid: string): DeviceLedger | null {
  try {
    return JSON.parse(localStorage.getItem(deviceKey(uid)) ?? 'null') as DeviceLedger | null
  } catch {
    return null
  }
}

function writeDevice(uid: string, data: DeviceLedger) {
  try {
    localStorage.setItem(deviceKey(uid), JSON.stringify(data))
  } catch {
    /* storage blocked: the session keeps it in memory */
  }
}

/** The ready-made demo account (Meena) used by "Try the demo". */
export const DEMO_UID = 'device-demo'
function demoLedger(): DeviceLedger {
  return {
    profile: {
      name: SAMPLE_USER.name,
      email: SAMPLE_USER.email,
      mobile: SAMPLE_USER.mobile,
      bankCode: 'SBI',
      last4: SAMPLE_USER.accountLast4,
      upiId: SAMPLE_UPI_ID,
      setupDone: true,
    },
    balance: SAMPLE_BALANCE,
    more: [{ id: 'HDFC', bankCode: 'HDFC', last4: '8093', upiId: 'meena.8093@hshield', balance: 18400 }],
    payments: [...PAYMENTS],
  }
}

// ---------- cloud mode ----------

interface PaymentDoc {
  name: string
  upi: string
  amountPaise: number
  at: string
  status: Payment['status']
  score?: number
  label?: string
  reasons?: ScoreReason[]
  note?: string
  ref?: string
  /** Which linked account paid. Left out for the main account. */
  account?: string
}

const fromDoc = (id: string, d: PaymentDoc): Payment => ({
  id,
  name: d.name,
  upi: d.upi,
  amount: d.amountPaise / 100,
  at: d.at,
  status: d.status,
  score: d.score,
  label: d.label,
  reasons: d.reasons,
  ref: d.ref,
  note: d.note,
  account: d.account,
})

function watchCloud(uid: string) {
  const fb = getFirebase()
  if (!fb) return
  const { db } = fb
  stopCloud.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => emit({ profile: snap.exists() ? (snap.data() as Profile) : null, ready: true }),
      () => emit({ ready: true }),
    ),
    onSnapshot(doc(db, 'accounts', uid), (snap) => emit({ balance: snap.exists() ? (snap.data().balancePaise as number) / 100 : 0 })),
    onSnapshot(
      collection(db, 'accounts', uid, 'more'),
      (snap) =>
        emit({
          more: snap.docs.map((d) => {
            const a = d.data() as { balancePaise: number; bankCode: string; last4: string; upiId: string }
            return { id: d.id, bankCode: a.bankCode, last4: a.last4, upiId: a.upiId, balance: a.balancePaise / 100 }
          }),
        }),
      () => {},
    ),
    onSnapshot(query(collection(db, 'users', uid, 'payments'), orderBy('at', 'desc'), limit(200)), (snap) =>
      emit({ payments: snap.docs.map((d) => fromDoc(d.id, d.data() as PaymentDoc)) }),
    ),
  )
}

// ---------- public API ----------

let mode: 'cloud' | 'device' = 'device'

/** Start following a signed-in person's data (or stop, with null). */
export function openLedger(uid: string | null, how: 'cloud' | 'device', start?: { name: string; email: string }) {
  stopCloud.forEach((s) => s())
  stopCloud = []
  mode = how
  if (!uid) return emit({ ...EMPTY, ready: true })
  emit({ ...EMPTY, uid })
  if (how === 'cloud') return watchCloud(uid)
  let data = readDevice(uid)
  if (!data) {
    data =
      uid === DEMO_UID
        ? demoLedger()
        : { profile: { name: start?.name ?? '', email: start?.email ?? '', setupDone: false }, balance: 0, payments: [] }
    writeDevice(uid, data)
  }
  emit({ ready: true, profile: data.profile, balance: data.balance, more: data.more ?? [], payments: data.payments })
}

function saveDeviceState() {
  if (!state.uid || !state.profile) return
  writeDevice(state.uid, { profile: state.profile, balance: state.balance, more: state.more, payments: state.payments })
}

/** Waits until the signed-in person's profile has arrived (or it is clear that it won't). */
export function profileLoaded(ms = 8000): Promise<Profile | null> {
  if (state.ready) return Promise.resolve(state.profile)
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      listeners.delete(check)
      resolve(state.profile)
    }
    const check = () => {
      if (state.ready) finish()
    }
    const timer = setTimeout(finish, ms)
    listeners.add(check)
  })
}

/** Save what the person told us during setup. */
export async function saveProfile(change: Partial<Profile>) {
  const uid = state.uid
  if (!uid) return
  const profile = { ...(state.profile ?? { name: '', email: '', setupDone: false }), ...change }
  if (mode === 'cloud') {
    const fb = getFirebase()
    if (fb) await setDoc(doc(fb.db, 'users', uid), { ...profile, updatedAt: serverTimestamp() }, { merge: true })
  }
  emit({ profile })
  if (mode === 'device') saveDeviceState()
}

/**
 * Link a (practice) bank account and give it its starting balance, once.
 * The first one becomes the main account; more can be added, one per bank. Returns the account's id.
 */
export async function openAccount(bankCode: string, last4: string, upiId: string): Promise<string> {
  const uid = state.uid
  if (!uid) return MAIN
  if (state.profile?.bankCode === bankCode) return MAIN
  if (state.profile?.bankCode) {
    if (state.more.some((a) => a.id === bankCode)) return bankCode
    if (mode === 'cloud') {
      const fb = getFirebase()
      if (!fb) throw new LedgerError('offline')
      await setDoc(doc(fb.db, 'accounts', uid, 'more', bankCode), { balancePaise: STARTING_BALANCE * 100, bankCode, last4, upiId, createdAt: serverTimestamp() })
    }
    if (!state.more.some((a) => a.id === bankCode)) emit({ more: [...state.more, { id: bankCode, bankCode, last4, upiId, balance: STARTING_BALANCE }] })
    if (mode === 'device') saveDeviceState()
    return bankCode
  }
  if (mode === 'cloud') {
    const fb = getFirebase()
    if (fb) {
      const ref = doc(fb.db, 'accounts', uid)
      const existing = await getDoc(ref)
      if (!existing.exists()) {
        await setDoc(ref, { balancePaise: STARTING_BALANCE * 100, bankCode, last4, upiId, createdAt: serverTimestamp() })
      }
    }
  } else if (!state.payments.length && state.balance === 0) {
    emit({ balance: STARTING_BALANCE })
  }
  await saveProfile({ bankCode, last4, upiId })
  return MAIN
}

export interface NewPayment {
  name: string
  upi: string
  amount: number
  status: Payment['status']
  score?: number
  label?: string
  reasons?: ScoreReason[]
  note?: string
  ref?: string
  at?: string
  /** Pay from this linked account (the main one if left out). */
  account?: string
}

export class LedgerError extends Error {}

/**
 * Record a payment. A sent payment takes the money from the balance in the same write,
 * so the two can never disagree. Stopped payments are recorded without moving money.
 */
export async function recordPayment(p: NewPayment): Promise<Payment> {
  const uid = state.uid
  if (!uid) throw new LedgerError('signedOut')
  const moves = p.status === 'safe' || p.status === 'warned'
  if (moves && isPaused()) throw new LedgerError('paused')
  const extra = p.account && p.account !== MAIN ? p.account : undefined
  const from = extra ? state.more.find((a) => a.id === extra) : { balance: state.balance }
  if (moves && (!from || p.amount > from.balance)) throw new LedgerError('balance')
  const at = p.at ?? new Date().toISOString()
  const amountPaise = Math.round(p.amount * 100)
  if (mode === 'cloud') {
    const fb = getFirebase()
    if (!fb) throw new LedgerError('offline')
    const ref = doc(collection(fb.db, 'users', uid, 'payments'))
    const batch = writeBatch(fb.db)
    const data: PaymentDoc = { name: p.name, upi: p.upi, amountPaise, at, status: p.status }
    if (p.score !== undefined) data.score = p.score
    if (p.label) data.label = p.label
    if (p.reasons?.length) data.reasons = p.reasons
    if (p.note) data.note = p.note
    if (p.ref) data.ref = p.ref
    if (moves && extra) data.account = extra
    batch.set(ref, data)
    if (moves) batch.update(extra ? doc(fb.db, 'accounts', uid, 'more', extra) : doc(fb.db, 'accounts', uid), { balancePaise: increment(-amountPaise), lastPaymentId: ref.id })
    await batch.commit()
    return fromDoc(ref.id, data)
  }
  const payment: Payment = { id: `p-${Date.now().toString(36)}`, name: p.name, upi: p.upi, amount: p.amount, at, status: p.status, score: p.score, label: p.label, reasons: p.reasons, ref: p.ref, note: p.note, account: extra }
  const after = (balance: number) => Math.round((balance - p.amount) * 100) / 100
  emit({
    payments: [payment, ...state.payments],
    balance: moves && !extra ? after(state.balance) : state.balance,
    more: moves && extra ? state.more.map((a) => (a.id === extra ? { ...a, balance: after(a.balance) } : a)) : state.more,
  })
  saveDeviceState()
  return payment
}

/** For tests. */
export function resetLedger() {
  stopCloud.forEach((s) => s())
  stopCloud = []
  state = EMPTY
  listeners.forEach((l) => l())
}
