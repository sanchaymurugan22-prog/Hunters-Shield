/** Sample family and case data for Part A. From step 15 this comes from Firestore. */

export const GUARDIAN = {
  name: 'Arjun Raghavan',
  short: 'Arjun',
  relation: 'son',
  city: 'Chennai',
  phone: '+91 98xxx x5521',
}

export const PROTECTED = {
  name: 'Lakshmi',
  short: 'Amma',
  relation: 'mother',
  since: '2026-10-04',
  safe: 28,
  warnings: 2,
  scams: 0,
}

/** A payment by Amma held for the family's OK. Cancelled after 30 minutes if no one answers. */
export const HELD_PAYMENT = {
  to: 'Selvam Traders',
  upi: 'selvam.traders@okicici',
  amount: 6000,
  reason: 'newReceiver',
  heldMinutesAgo: 5,
  holdMinutes: 30,
}

/** The scam stopped on 10 December, used by the alert, complaint and evidence screens. */
export const CASE = {
  id: 'case-1210',
  kind: 'digitalArrest',
  start: '2026-12-10T11:17:00+05:30',
  end: '2026-12-10T11:42:00+05:30',
  amount: 48000,
  caller: '+91 90xxx x2741',
  upi: 'rbi.safe.acc@ybl',
  city: 'Coimbatore',
}

export const EVIDENCE = [
  {
    id: 'case-1210',
    kind: 'digitalArrest',
    date: '2026-12-10',
    state: 'complaintReady',
    files: [
      { name: 'Call log.pdf', hash: '0x7c3f9e21d4b08a6f55c1e0b3d27a4c9183f6e2b0a51d7c4e9f08b6a3d2c1a91e' },
      { name: 'Payment screen.png', hash: '0x2a91c07fe4d3b65a18c9e2f70d4b3a6c51e8f92d07b4a6c3e1f5d82a9b0c4e17' },
      { name: 'Timeline.pdf', hash: '0x9d04b6e1a3c7f25d80e4b19c6a2f7d3e05b8c1a4f96e2d7b3c0a5f81e4d6b92c' },
    ],
    sealedAt: '2026-12-10T11:44:00+05:30',
  },
  {
    id: 'case-1208',
    kind: 'kyc',
    date: '2026-12-08',
    state: 'reported',
    files: [{ name: 'KYC message.png', hash: '0x51e8b2d4c07a93f6e1d5b8a2c4f709e3d6b1a85c2f4e07d9b3a6c18e5f2d4b70' }],
    sealedAt: '2026-12-08T19:02:00+05:30',
  },
  {
    id: 'case-1202',
    kind: 'fakeQr',
    date: '2026-12-02',
    state: 'reported',
    files: [
      { name: 'QR sticker.jpg', hash: '0xc4f2a71e9d03b6584e1a2c7d9f05b3e86a1d4c72f9b0e3a5d68c1f4b27e9a03d' },
      { name: 'Shop name.jpg', hash: '0x08b3e5d1a7c49f62e0b4d8a1c3f75e2b96d0a4c8e1f3b75d2a9c06e4f81b3d5a' },
    ],
    sealedAt: '2026-12-02T17:25:00+05:30',
  },
] as const

export type EvidenceCase = (typeof EVIDENCE)[number]

/** minutesAgo keeps the sample feeling current: the newest came in about 40 minutes ago. */
export const NOTIFICATIONS = [
  { id: 'n1', type: 'safety', key: 'scamStopped', minutesAgo: 40, to: '/pay/stopped' },
  { id: 'n2', type: 'safety', key: 'complaintReady', minutesAgo: 39, to: '/recovery/complaint' },
  { id: 'n3', type: 'payments', key: 'sentRavi', minutesAgo: 128, to: '/history' },
  { id: 'n4', type: 'family', key: 'ammaHold', minutesAgo: 1500, to: '/family/alert' },
  { id: 'n5', type: 'safety', key: 'nearYou', minutesAgo: 17280, to: '/school' },
  { id: 'n6', type: 'safety', key: 'report', minutesAgo: 27360, to: '/safety-report' },
] as const

export type NotificationType = 'safety' | 'payments' | 'family'
