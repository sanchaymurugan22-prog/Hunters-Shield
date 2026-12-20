import { CONTACTS, REPORTED_UPI, findContact, type Contact } from '../../lib/sample'

/** A UPI ID looks like name@bank: letters, digits, dots, dashes or underscores, then @ and the bank's handle. */
export const isUpiId = (value: string) => /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,64}$/i.test(value.trim())

export type ReceiverCheck =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'known'; contact: Contact }
  | { kind: 'reported'; upi: string; reports: number }
  | { kind: 'new'; upi: string }

/** What we can say about a receiver before any money moves (Part A: from sample data). */
export function checkReceiver(input: string): ReceiverCheck {
  const upi = input.trim().toLowerCase()
  if (!upi) return { kind: 'empty' }
  if (!isUpiId(upi)) return { kind: 'invalid' }
  const reports = REPORTED_UPI[upi]
  if (reports) return { kind: 'reported', upi, reports }
  const contact = findContact(upi)
  return contact ? { kind: 'known', contact } : { kind: 'new', upi }
}

export const searchContacts = (q: string) => {
  const query = q.trim().toLowerCase()
  return query ? CONTACTS.filter((c) => `${c.name} ${c.upi}`.toLowerCase().includes(query)) : CONTACTS
}
