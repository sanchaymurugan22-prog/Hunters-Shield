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
