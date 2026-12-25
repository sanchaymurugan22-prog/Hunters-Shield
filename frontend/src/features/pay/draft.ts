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
  /** The caller's number, when known. */
  caller?: string
  /** What the person told Guardian, in their own words, for the complaint. */
  said?: string[]
  /** Set when the receiver was saved as trusted from the amber warning. */
  trusted?: boolean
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

/** The best name we know for a UPI ID: a saved contact, the bank's verified name, or the ID itself. */
export function displayName(upi: string) {
  return findContact(upi)?.name ?? UPI_REGISTRY[upi.toLowerCase()]?.name ?? upi
}

/** A 12-digit UPI reference (RRN), as banks show on receipts. */
export const makeReference = () => String(Math.floor(1e11 + Math.random() * 9e11))
