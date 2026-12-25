import { CONTACTS } from '../../lib/sample'
import { useAccount } from '../account/useAccount'

export interface Person {
  name: string
  upi: string
}

/** The people this person has paid, newest first, then the practice contacts to try. Only a name and a UPI ID: no labels. */
export function usePeople(): Person[] {
  const { payments } = useAccount()
  const seen = new Set<string>()
  const list: Person[] = []
  const paid = payments.filter((p) => p.status === 'safe' || p.status === 'warned').map((p) => ({ name: p.name, upi: p.upi }))
  for (const p of [...paid, ...CONTACTS]) {
    const upi = p.upi.toLowerCase()
    if (seen.has(upi)) continue
    seen.add(upi)
    list.push({ name: CONTACTS.find((c) => c.upi === upi)?.name ?? p.name, upi: p.upi })
  }
  return list
}
