import { act, fireEvent, screen } from '@testing-library/react'
import type { LiveCall } from '../../lib/native'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { savePayment } from './draft'

/** Stands in for the phone: what call is on, and whether Android lets us cut it. */
const phone = vi.hoisted(() => ({ call: { kind: 'none', held: false } as { kind: string; held: boolean }, canCut: true, cuts: 0 }))
vi.mock('../../lib/native', async (original) => ({
  ...(await original<typeof import('../../lib/native')>()),
  isAndroidApp: () => true,
  onCallNow: async () => phone.call.kind !== 'none',
  liveCall: async () => ({ ...phone.call }) as LiveCall,
  endCallNow: async () => {
    phone.cuts++
    if (phone.canCut) phone.call = { kind: 'none', held: false }
    return phone.canCut
  },
  DeviceVoice: { info: async () => ({ listen: false }), speak: async () => {}, stopSpeaking: async () => {}, listen: async () => ({ text: '' }), stopListening: async () => {} },
}))

const tick = (ms = 1200) => act(() => new Promise((r) => setTimeout(r, ms)))
const say = (text: string) => {
  const box = screen.getByLabelText('Type your answer')
  fireEvent.change(box, { target: { value: text } })
  fireEvent.submit(box.closest('form')!)
}
const payTen = async () => {
  const router = renderApp('/pay/amount?to=lakshmi.r@oksbi&am=10')
  fireEvent.change(await screen.findByLabelText('What is this payment for?'), { target: { value: 'milk' } })
  await tick(50)
  fireEvent.click(screen.getByRole('button', { name: 'Pay ₹10' }))
  return router
}

beforeEach(() => {
  sessionStorage.clear()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
  Object.assign(phone, { call: { kind: 'none', held: false }, canCut: true, cuts: 0 })
})

describe('paying during a call (Android app)', () => {
  it('checks even ₹10 to family, cuts the call with one tap, then asks', async () => {
    phone.call = { kind: 'phone', held: false }
    await payTen()
    fireEvent.click(await screen.findByRole('button', { name: 'Cut the call and check' }))
    await screen.findByText('Was the person on that call asking you to pay? Who are they, and why?', {}, { timeout: 4000 })
    expect(phone.cuts).toBe(1)
    say('My mother, she needs milk for home')
    expect(await screen.findByRole('button', { name: 'Continue to UPI PIN' })).toBeInTheDocument()
  }, 15000)

  it('asks the person to cut a WhatsApp call, and starts by itself when it ends', async () => {
    phone.call = { kind: 'internet', held: false }
    await payTen()
    expect(await screen.findByText(/This is a WhatsApp or video call/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cut the call and check' })).not.toBeInTheDocument()
    phone.call = { kind: 'none', held: false }
    expect(await screen.findByText('Call ended', {}, { timeout: 4000 })).toBeInTheDocument()
  }, 15000)

  it('says so when the phone refuses to cut the call', async () => {
    Object.assign(phone, { call: { kind: 'phone', held: false }, canCut: false })
    await payTen()
    fireEvent.click(await screen.findByRole('button', { name: 'Cut the call and check' }))
    expect(await screen.findByText(/Your phone didn't let us cut it/)).toBeInTheDocument()
  }, 15000)

  it('goes back to the check when a call comes at the PIN screen', async () => {
    savePayment({ upi: 'lakshmi.r@oksbi', name: 'Amma', amount: 10, note: 'milk', cleared: true, result: { score: 5, level: 'green', reasons: [], good: [] } })
    const router = renderApp('/pay/pin')
    await screen.findByText('Enter your 6-digit UPI PIN')
    phone.call = { kind: 'phone', held: false }
    expect(await screen.findByRole('heading', { name: 'Cut the call first' }, { timeout: 4000 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pay/guardian')
  }, 15000)
})
