import { fireEvent, screen, within } from '@testing-library/react'
import i18n from '../../i18n'
import modelJson from '../../../public/models/shield-model.json'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { setModelForTests, type ShieldModel } from '../shield/ml'
import { whyLines } from '../shield/why'
import { scorePayment } from './score'

beforeEach(() => {
  setModelForTests(modelJson as unknown as ShieldModel)
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})
afterEach(() => setModelForTests(null))

const noon = new Date('2026-12-27T12:00:00+05:30')
const paid = (upi: string, amount: number, times: number) =>
  Array.from({ length: times }, (_, i) => ({ upi, amount, at: `2026-12-${10 + i}T12:00:00+05:30`, status: 'safe' }))
const textOf = (ctx: Parameters<typeof scorePayment>[0]) => {
  const { careful, good } = whyLines(i18n.t, scorePayment(ctx))
  return { careful: careful.map((l) => `${l.text}|${l.note ?? ''}`), good: good.map((l) => `${l.text}|${l.note ?? ''}`) }
}

it('explains the score in plain words on a phone, with nothing technical', async () => {
  renderApp('/pay/amount?to=9566662100@nyes&am=2000')
  const why = await screen.findByRole('button', { name: 'Why this score?' })
  fireEvent.click(why)
  expect(within(screen.getByRole('list', { name: 'Please check' })).getByText('You have never paid this receiver before')).toBeInTheDocument()
  expect(within(screen.getByRole('list', { name: 'Good signs' })).getByText('No one has reported this UPI ID to us')).toBeInTheDocument()
  expect(screen.getByText(/That is why the score is \d+ out of 100/)).toBeInTheDocument()
  for (const word of [/scam model/i, /clear rules/i, /average/i, /more like/i]) expect(screen.queryByText(word)).not.toBeInTheDocument()
  // The website can't see calls, so it never claims that there is none.
  expect(screen.queryByText(/No call/)).not.toBeInTheDocument()
  fireEvent.click(why)
  expect(screen.queryByRole('list', { name: 'Good signs' })).not.toBeInTheDocument()
})

it('uses the real numbers of the payment', () => {
  const history = [...paid('shop@ybl', 500, 2), ...paid('friend@okaxis', 500, 5)]
  const small = textOf({ upi: 'shop@ybl', amount: 500, at: noon, history })
  expect(small.careful[0]).toContain('You have paid them only 2 times before')
  expect(small.good).toContain('₹500 is a normal amount for you|You usually pay about ₹500.')
  expect(textOf({ upi: 'friend@okaxis', amount: 400, at: noon, history }).good[0]).toContain('You have paid them 5 times before')
  expect(textOf({ upi: 'shop@ybl', amount: 5000, at: noon, history }).careful).toContain('₹5,000 is 10 times your usual payment|You usually pay about ₹500.')
})

it('says who reported a scammer and how new the ID is', () => {
  const { careful } = textOf({ upi: 'rbi.safe.acc@ybl', amount: 48000, at: noon })
  expect(careful[0]).toBe('142 people have reported this UPI ID as a scam|It is safer not to pay.')
  expect(careful.join()).toContain('This UPI ID is only 3 days old')
})

it('never says what someone usually pays before it knows', () => {
  const { careful, good } = textOf({ upi: 'new@ybl', amount: 300, at: noon })
  expect([...careful, ...good].join()).not.toContain('usually pay about')
  expect(good.join()).not.toContain('normal amount')
})

it('has words for every reason the score can give', () => {
  for (const key of Object.keys(i18n.getResource('en', 'translation', 'shieldReason') as object)) {
    if (key === 'unusualAmount' || key === 'amountAboveUsual') continue
    expect(i18n.exists(`why.note.${key}`), key).toBe(true)
  }
})
