import { findContact, UPI_REGISTRY } from '../../lib/sample'
import type { ShieldResult } from './score'

/**
 * The payment being made, carried from screen to screen (amount → check → PIN → done).
 * Kept for this browser tab only. The UPI PIN is never stored, here or anywhere.
 */
export interface PaymentDraft {
  upi: string
  name: string
  amount: number
  note?: string
  result?: ShieldResult
  /** What the app knew about the receiver and the person's habits, for Guardian's lookups. */
  facts?: { reports: number; timesPaid: number; usual: number }
  /** A phone call was going on: seen by the Android app, or acted out in the Demo Control Panel. */
  onCall?: boolean
  /** They told us about the call themselves (the website can't see calls), so we wait until they say it is cut. */
  callTold?: boolean
  /** Checked while the call was still on, by typing: don't ask again at the PIN. */
  callOk?: boolean
  /** The caller's number, when known. */
  caller?: string
  /** What the person told Guardian, in their own words, for the complaint. */
  said?: string[]
  /** Which check it needs: the voice check for ₹5,000 or more, or when small payments to one person add up to that. */
  check?: 'light' | 'big' | 'split'
  /** Already sent to this person today, when that is why it is checked. */
  sentToday?: number
  /** Set once our check let it through. The PIN screen opens only then. */
  cleared?: boolean
  /** The linked bank account that pays. */
  account?: string
  /** Pay with a connected app instead: our check first, then that app asks for its own PIN. */
  app?: { id: string; name: string; upi: string }
  /** UPI reference number once the bank confirms. */
  reference?: string
  at?: string
}

const KEY = 'hs.payment'

export function readPayment(): PaymentDraft | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as PaymentDraft | null
  } catch {
    return null
  }
}

export function savePayment(draft: PaymentDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    /* storage blocked: the flow still works within this page */
  }
}

/** Where a payment goes once the check is passed: our PIN screen, or the connected app. */
export const pinStep = (draft: PaymentDraft) => (draft.app ? '/pay/open-app' : '/pay/pin')

/** The best name we know for a UPI ID: a saved contact, the bank's verified name, or the ID itself. */
export function displayName(upi: string) {
  return findContact(upi)?.name ?? UPI_REGISTRY[upi.toLowerCase()]?.name ?? upi
}

/** A 12-digit UPI reference (RRN), as banks show on receipts. */
export const makeReference = () => String(Math.floor(1e11 + Math.random() * 9e11))
