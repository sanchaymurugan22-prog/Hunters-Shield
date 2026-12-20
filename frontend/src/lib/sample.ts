/**
 * Sample data shown while the screens are built (Part A of the build plan).
 * The same person and numbers as the designs. Replaced by real data from step 13 on.
 */
export const SAMPLE_USER = {
  name: 'Meena Raghavan',
  email: 'meena.r@email.com',
  mobile: '98765 44417',
  accountLast4: '4417',
} as const

export interface Bank {
  code: string
  short: string
  name: string
  /** Short name for small spaces. */
  label: string
  /** Tile colour. Brand logos are not used: only the bank's initials. */
  tone: string
}

export const BANKS: readonly Bank[] = [
  { code: 'SBI', short: 'SBI', name: 'State Bank of India', label: 'SBI', tone: 'from-[#1d6fd8] to-[#0b3f8f]' },
  { code: 'HDFC', short: 'HD', name: 'HDFC Bank', label: 'HDFC', tone: 'from-[#2563eb] to-[#1e3a8a]' },
  { code: 'ICICI', short: 'IC', name: 'ICICI Bank', label: 'ICICI', tone: 'from-[#f97316] to-[#b45309]' },
  { code: 'AXIS', short: 'AX', name: 'Axis Bank', label: 'Axis', tone: 'from-[#be185d] to-[#831843]' },
  { code: 'IB', short: 'IB', name: 'Indian Bank', label: 'Indian Bank', tone: 'from-[#0ea5e9] to-[#0369a1]' },
  { code: 'CANARA', short: 'CB', name: 'Canara Bank', label: 'Canara', tone: 'from-[#facc15] to-[#ca8a04]' },
  { code: 'KOTAK', short: 'KO', name: 'Kotak Mahindra Bank', label: 'Kotak', tone: 'from-[#ef4444] to-[#991b1b]' },
  { code: 'BOB', short: 'BB', name: 'Bank of Baroda', label: 'Baroda', tone: 'from-[#fb923c] to-[#c2410c]' },
  { code: 'KVB', short: 'KV', name: 'Karur Vysya Bank', label: 'KVB', tone: 'from-[#16a34a] to-[#14532d]' },
  { code: 'IOB', short: 'IO', name: 'Indian Overseas Bank', label: 'IOB', tone: 'from-[#6366f1] to-[#3730a3]' },
  { code: 'PNB', short: 'PN', name: 'Punjab National Bank', label: 'PNB', tone: 'from-[#a855f7] to-[#6b21a8]' },
  { code: 'UBI', short: 'UB', name: 'Union Bank of India', label: 'Union Bank', tone: 'from-[#14b8a6] to-[#0f766e]' },
]

export const SAMPLE_UPI_ID = 'meena.r@hshield'
export const SAMPLE_BALANCE = 42850

export interface Contact {
  name: string
  upi: string
  /** Trusted: paid many times, name matches the bank. */
  trust: 'trusted' | 'paidOnce' | 'new'
  timesPaid: number
  /** How old the UPI ID is, in years. */
  upiAgeYears: number
  scamReports: number
}

export const CONTACTS: readonly Contact[] = [
  { name: 'Amma', upi: 'lakshmi.r@oksbi', trust: 'trusted', timesPaid: 48, upiAgeYears: 6, scamReports: 0 },
  { name: 'Ravi Kumar', upi: 'ravi.kumar@okhdfc', trust: 'trusted', timesPaid: 12, upiAgeYears: 3, scamReports: 0 },
  { name: 'Anna Stores', upi: 'annastores@ybl', trust: 'trusted', timesPaid: 31, upiAgeYears: 4, scamReports: 0 },
  { name: 'Priya', upi: 'priya.n@okicici', trust: 'trusted', timesPaid: 9, upiAgeYears: 5, scamReports: 0 },
  { name: 'Ganesh Sweets', upi: 'ganeshsweets@paytm', trust: 'paidOnce', timesPaid: 1, upiAgeYears: 2, scamReports: 0 },
  { name: 'Arjun', upi: 'arjun.r@oksbi', trust: 'trusted', timesPaid: 22, upiAgeYears: 7, scamReports: 0 },
]

export const findContact = (upi: string) => CONTACTS.find((c) => c.upi.toLowerCase() === upi.trim().toLowerCase())

export type PaymentStatus = 'safe' | 'warned' | 'stopped' | 'received'

export interface ScoreReason {
  key: string
  points: number
}

export interface TimelineEvent {
  time: string
  key: string
}

export interface Payment {
  id: string
  name: string
  upi: string
  /** Rupees. Positive amounts; direction comes from the status. */
  amount: number
  at: string
  status: PaymentStatus
  /** Shield Score, 0–100. Received money is not scored. */
  score?: number
  /** For payments that were stopped: the story the scammer used. */
  label?: string
  reasons?: ScoreReason[]
  timeline?: TimelineEvent[]
  proof?: { hash: string; block: number }
}

/** The person's payments, newest first (10 Dec 2026 is "today" in the designs). */
export const PAYMENTS: readonly Payment[] = [
  {
    id: 'p-1042',
    name: 'Fake CBI officer',
    upi: 'rbi.safe.acc@ybl',
    amount: 48000,
    at: '2026-12-10T11:42:00+05:30',
    status: 'stopped',
    score: 94,
    label: 'RBI Safe Account',
    reasons: [
      { key: 'reportedCall', points: 32 },
      { key: 'unusualAmount', points: 21 },
      { key: 'newReportedUpi', points: 19 },
      { key: 'digitalArrest', points: 14 },
      { key: 'appSwitching', points: 8 },
    ],
    timeline: [
      { time: '11:17', key: 'callStarted' },
      { time: '11:40', key: 'typedNewUpi' },
      { time: '11:41', key: 'turnedRed' },
      { time: '11:42', key: 'callerHungUp' },
      { time: '11:43', key: 'familyAlerted' },
    ],
    proof: { hash: '0x7c3f9b2e41d0a5c8e6f17b3d92a04c5e8f1b6d27a3c90e4f5b18d62c7a91e', block: 18442190 },
  },
  {
    id: 'p-1041',
    name: 'Ravi Kumar',
    upi: 'ravi.kumar@okhdfc',
    amount: 1500,
    at: '2026-12-10T10:14:00+05:30',
    status: 'safe',
    score: 8,
    reasons: [
      { key: 'trustedReceiver', points: 0 },
      { key: 'usualAmount', points: 0 },
      { key: 'nameMatches', points: 0 },
    ],
  },
  { id: 'p-1040', name: 'Amma', upi: 'lakshmi.r@oksbi', amount: 2000, at: '2026-12-09T18:05:00+05:30', status: 'safe', score: 3, reasons: [{ key: 'family', points: 0 }, { key: 'usualAmount', points: 0 }] },
  {
    id: 'p-1039',
    name: 'Ganesh Sweets',
    upi: 'ganeshsweets@paytm',
    amount: 900,
    at: '2026-12-09T23:40:00+05:30',
    status: 'warned',
    score: 46,
    reasons: [
      { key: 'lateNight', points: 18 },
      { key: 'firstTimeReceiver', points: 16 },
      { key: 'amountAboveUsual', points: 12 },
    ],
  },
  { id: 'p-1038', name: 'Arjun', upi: 'arjun.r@oksbi', amount: 5000, at: '2026-12-08T20:30:00+05:30', status: 'received' },
  { id: 'p-1037', name: 'Anna Stores', upi: 'annastores@ybl', amount: 640, at: '2026-12-08T09:30:00+05:30', status: 'safe', score: 5, reasons: [{ key: 'trustedReceiver', points: 0 }] },
  { id: 'p-1036', name: 'TNEB electricity bill', upi: 'tneb.bill@sbi', amount: 1240, at: '2026-12-06T11:10:00+05:30', status: 'safe', score: 2, reasons: [{ key: 'verifiedBiller', points: 0 }] },
  { id: 'p-1035', name: 'Priya', upi: 'priya.n@okicici', amount: 350, at: '2026-12-04T13:25:00+05:30', status: 'safe', score: 6, reasons: [{ key: 'trustedReceiver', points: 0 }] },
  { id: 'p-1034', name: 'Priya', upi: 'priya.n@okicici', amount: 350, at: '2026-12-03T19:02:00+05:30', status: 'received' },
]

export const findPayment = (id: string) => PAYMENTS.find((p) => p.id === id)

/** Money received in Shop mode today (for shop owners). */
export const SHOP_PAYMENTS = [
  { name: 'Karthik S', amount: 240, time: '4:12 pm' },
  { name: 'Lakshmi', amount: 85, time: '4:03 pm' },
  { name: 'Suresh M', amount: 1150, time: '3:51 pm' },
  { name: 'Divya', amount: 60, time: '3:30 pm' },
] as const

/** This month's safety summary (Home and Safety Report). */
export const SAMPLE_MONTH = { month: '2026-12', safe: 42, warned: 4, stopped: 1, saved: 48000, checked: 214 } as const

/** UPI IDs that people have reported as scams (the Shared Scam List, step 19). */
export const REPORTED_UPI: Record<string, number> = { 'rbi.safe.acc@ybl': 2, 'kyc.update.help@axl': 7 }
