import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, increment, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-hunters-shield',
    firestore: { rules: readFileSync(fileURLToPath(new URL('../firestore.rules', import.meta.url)), 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const verifiedAs = (uid: string) => env.authenticatedContext(uid, { email_verified: true }).firestore()
const unverifiedAs = (uid: string) => env.authenticatedContext(uid, { email_verified: false }).firestore()

async function seedAccount(uid: string, balancePaise = 5000000) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'accounts', uid), { balancePaise, bankCode: 'SBI', last4: '1234', upiId: 'meena.1234@hshield' })
  })
}

const payment = (amountPaise: number, status = 'safe') => ({ name: 'Anna Stores', upi: 'anna@okaxis', amountPaise, at: '2026-12-21T10:00:00Z', status, score: 6 })

describe('profiles', () => {
  it('lets people read and write only their own profile', async () => {
    const meena = unverifiedAs('meena')
    await assertSucceeds(setDoc(doc(meena, 'users', 'meena'), { name: 'Meena', email: 'm@x.in', setupDone: false }))
    await assertSucceeds(getDoc(doc(meena, 'users', 'meena')))
    await assertFails(getDoc(doc(meena, 'users', 'ravi')))
    await assertFails(setDoc(doc(meena, 'users', 'ravi'), { name: 'Hacked' }))
  })

  it('refuses unknown fields', async () => {
    await assertFails(setDoc(doc(unverifiedAs('meena'), 'users', 'meena'), { name: 'Meena', isAdmin: true }))
  })
})

describe('practice account and payments', () => {
  it('opens an account only with the fixed starting balance, and only once verified', async () => {
    const fields = { bankCode: 'SBI', last4: '1234', upiId: 'meena.1234@hshield' }
    await assertFails(setDoc(doc(unverifiedAs('meena'), 'accounts', 'meena'), { balancePaise: 5000000, ...fields }))
    await assertFails(setDoc(doc(verifiedAs('meena'), 'accounts', 'meena'), { balancePaise: 99999999, ...fields }))
    await assertSucceeds(setDoc(doc(verifiedAs('meena'), 'accounts', 'meena'), { balancePaise: 5000000, ...fields }))
  })

  it('takes a sent payment off the balance in the same write', async () => {
    await seedAccount('meena')
    const db = verifiedAs('meena')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'meena', 'payments', 'p1'), payment(64000))
    batch.update(doc(db, 'accounts', 'meena'), { balancePaise: increment(-64000), lastPaymentId: 'p1' })
    await assertSucceeds(batch.commit())
  })

  it('refuses a payment that does not take the money, or takes the wrong amount', async () => {
    await seedAccount('meena')
    const db = verifiedAs('meena')
    await assertFails(setDoc(doc(db, 'users', 'meena', 'payments', 'p1'), payment(64000)))
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'meena', 'payments', 'p2'), payment(64000))
    batch.update(doc(db, 'accounts', 'meena'), { balancePaise: increment(-100), lastPaymentId: 'p2' })
    await assertFails(batch.commit())
  })

  it('never lets the balance go up or below zero', async () => {
    await seedAccount('meena', 10000)
    const db = verifiedAs('meena')
    await assertFails(updateDoc(doc(db, 'accounts', 'meena'), { balancePaise: 99999999 }))
    const batch = writeBatch(db)
    batch.set(doc(db, 'users', 'meena', 'payments', 'p3'), payment(20000))
    batch.update(doc(db, 'accounts', 'meena'), { balancePaise: increment(-20000), lastPaymentId: 'p3' })
    await assertFails(batch.commit())
  })

  it('lets someone link a second bank and pay from it, taking only that balance', async () => {
    await seedAccount('meena')
    const db = verifiedAs('meena')
    const more = (bank: string) => doc(db, 'accounts', 'meena', 'more', bank)
    const fields = { bankCode: 'HDFC', last4: '8093', upiId: 'meena.8093@hshield' }
    await assertFails(setDoc(more('HDFC'), { balancePaise: 90000000, ...fields }))
    await assertFails(setDoc(more('MYBANK'), { balancePaise: 5000000, ...fields, bankCode: 'MYBANK' }))
    await assertSucceeds(setDoc(more('HDFC'), { balancePaise: 5000000, ...fields }))
    await assertFails(updateDoc(more('HDFC'), { balancePaise: 6000000 }))

    const good = writeBatch(db)
    good.set(doc(db, 'users', 'meena', 'payments', 'm1'), { ...payment(64000), account: 'HDFC' })
    good.update(more('HDFC'), { balancePaise: increment(-64000), lastPaymentId: 'm1' })
    await assertSucceeds(good.commit())

    const wrongAccount = writeBatch(db)
    wrongAccount.set(doc(db, 'users', 'meena', 'payments', 'm2'), { ...payment(64000), account: 'HDFC' })
    wrongAccount.update(doc(db, 'accounts', 'meena'), { balancePaise: increment(-64000), lastPaymentId: 'm2' })
    await assertFails(wrongAccount.commit())
    await assertFails(getDoc(doc(verifiedAs('ravi'), 'accounts', 'meena', 'more', 'HDFC')))
  })

  it('records a stopped scam without moving money', async () => {
    await seedAccount('meena')
    await assertSucceeds(setDoc(doc(verifiedAs('meena'), 'users', 'meena', 'payments', 'p4'), payment(4800000, 'stopped')))
  })

  it('keeps other people out of my payments', async () => {
    await seedAccount('meena')
    await assertFails(getDoc(doc(verifiedAs('ravi'), 'users', 'meena', 'payments', 'p1')))
    await assertFails(getDoc(doc(verifiedAs('ravi'), 'accounts', 'meena')))
  })
})

describe('family', () => {
  it('links a guardian through an invite, then lets only the linked person send alerts', async () => {
    const meena = verifiedAs('meena')
    const arjun = verifiedAs('arjun')
    await assertSucceeds(setDoc(doc(meena, 'invites', 'INVITE-1234'), { from: 'meena', name: 'Meena' }))
    await assertFails(setDoc(doc(meena, 'links', 'meena_arjun'), { from: 'meena', to: 'arjun', invite: 'INVITE-1234' }))
    await assertSucceeds(setDoc(doc(arjun, 'links', 'meena_arjun'), { from: 'meena', to: 'arjun', fromName: 'Meena', toName: 'Arjun', invite: 'INVITE-1234' }))

    const alert = { from: 'meena', to: 'arjun', fromName: 'Meena', type: 'held', amountPaise: 600000, payee: 'Selvam Traders', at: 'now', status: 'held' }
    await assertSucceeds(setDoc(doc(meena, 'alerts', 'a1'), alert))
    await assertFails(setDoc(doc(verifiedAs('stranger'), 'alerts', 'a2'), { ...alert, from: 'stranger' }))

    await assertFails(updateDoc(doc(meena, 'alerts', 'a1'), { status: 'approved' }))
    await assertSucceeds(updateDoc(doc(arjun, 'alerts', 'a1'), { status: 'stopped', answeredAt: 'now' }))
  })
})

describe('Shared Scam List', () => {
  it('counts one report per person, and anyone signed in can read the list', async () => {
    const meena = verifiedAs('meena')
    const report = () => {
      const batch = writeBatch(meena)
      batch.set(doc(meena, 'reports', 'meena_upi-rbi'), { key: 'upi-rbi', type: 'upi', kind: 'police', at: 'now' })
      batch.set(doc(meena, 'scamList', 'upi-rbi'), { shown: 'rbi.safe.acc@ybl', type: 'upi', kind: 'police', count: 1, lastAt: 'now' })
      return batch.commit()
    }
    await assertSucceeds(report())
    await assertFails(report())
    await assertSucceeds(getDoc(doc(verifiedAs('ravi'), 'scamList', 'upi-rbi')))
    await assertFails(getDoc(doc(verifiedAs('ravi'), 'reports', 'meena_upi-rbi')))
  })
})

describe('Evidence Locker', () => {
  it('keeps only valid fingerprints, and only for the owner', async () => {
    const hash = '0x' + 'a'.repeat(64)
    await assertSucceeds(setDoc(doc(verifiedAs('meena'), 'evidence', 'meena', 'items', 'e1'), { name: 'Call log.pdf', hash, caseId: 'c1', at: 'now' }))
    await assertFails(setDoc(doc(verifiedAs('meena'), 'evidence', 'meena', 'items', 'e2'), { name: 'x', hash: 'not-a-hash', caseId: 'c1', at: 'now' }))
    await assertFails(getDoc(doc(verifiedAs('ravi'), 'evidence', 'meena', 'items', 'e1')))
  })
})

describe('scam links for the network map', () => {
  const link = { a: 'rbi.safe.acc@ybl', b: '+91 90000 12741', at: '2026-12-25T10:00:00Z' }
  it('lets a verified person add a link, without any trace of who they are', async () => {
    await assertSucceeds(setDoc(doc(verifiedAs('meena'), 'scamLinks', 'p1'), link))
    await assertFails(setDoc(doc(unverifiedAs('ravi'), 'scamLinks', 'p2'), link))
    await assertFails(setDoc(doc(verifiedAs('meena'), 'scamLinks', 'p3'), { ...link, reporter: 'meena' }))
    await assertFails(setDoc(doc(verifiedAs('meena'), 'scamLinks', 'p4'), { ...link, b: link.a }))
  })

  it('is read-only after that, and only for signed-in people', async () => {
    await assertSucceeds(setDoc(doc(verifiedAs('meena'), 'scamLinks', 'p1'), link))
    await assertSucceeds(getDoc(doc(unverifiedAs('ravi'), 'scamLinks', 'p1')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'scamLinks', 'p1')))
    await assertFails(updateDoc(doc(verifiedAs('meena'), 'scamLinks', 'p1'), { b: 'other@upi' }))
  })
})
