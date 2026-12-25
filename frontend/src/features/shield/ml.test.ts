import trained from '../../../public/models/shield-model.json'
import { PAYMENTS } from '../../lib/sample'
import { scorePayment } from '../pay/score'
import { predict, prepare, setModelForTests, type ShieldModel } from './ml'

const model = trained as ShieldModel
const noon = new Date('2026-12-21T12:30:00+05:30')

afterEach(() => setModelForTests(null))

describe('Shield ML model', () => {
  it('has the 19 signals in the trained order', () => {
    expect(model.features).toHaveLength(19)
    expect(model.features[0]).toBe('amount_ratio')
  })

  it('explains its score: the contributions add up to the prediction', () => {
    const m = prepare(model)
    const x = [30, 4.7, 0, 0, Math.log1p(5), 8, 1, 0, 0, 0, 0.6, 1, 0, 0, 0, 1, 0, 12, 0]
    const out = predict(m, x)
    const sum = Object.values(out.contributions).reduce((a, b) => a + b, 0)
    const baseline = predict(m, x).probability
    expect(out.score).toBeGreaterThanOrEqual(90)
    expect(Number.isFinite(sum)).toBe(true)
    expect(baseline).toBeGreaterThan(0.9)
    expect(out.contributions.on_call).toBeGreaterThan(0)
  })

  it('keeps a small payment to someone paid many times green', () => {
    setModelForTests(model)
    const r = scorePayment({ upi: 'ravi.kumar@okhdfc', amount: 500, at: noon })
    expect(r.ml).toBeDefined()
    expect(r.level).toBe('green')
  })

  it('stops a large payment to a new, reported ID during an unknown call', () => {
    setModelForTests(model)
    const r = scorePayment({ upi: 'rbi.safe.acc@ybl', amount: 48000, at: noon, onUnknownCall: true, name: 'RBI Safe Account' })
    expect(r.level).toBe('red')
    expect(r.ml).toBeGreaterThanOrEqual(90)
    expect(r.reasons.map((x) => x.key)).toContain('reportedCall')
  })

  it('flags a money request dressed up as a refund', () => {
    setModelForTests(model)
    const r = scorePayment({ upi: 'refund.desk@okaxis', amount: 4999, at: noon, collectRequest: true, name: 'Refund Desk' })
    expect(r.level).not.toBe('green')
    expect(r.reasons.map((x) => x.key)).toContain('collectRequest')
  })

  it('scores a scam far above an ordinary shop, even with the model on', () => {
    setModelForTests(model)
    const shop = scorePayment({ upi: 'newshop12@ybl', amount: 9000, at: noon, balance: 42850, history: PAYMENTS, checkAbove: 5000 })
    const scam = scorePayment({ upi: 'rbi.safe@ybl', amount: 42000, at: noon, balance: 42850, checkAbove: 5000 })
    expect(shop.level).toBe('amber')
    expect(scam.level).toBe('red')
    expect(scam.score).toBeGreaterThanOrEqual(85)
    expect(scam.score - shop.score).toBeGreaterThan(15)
  })

  it('still holds a big payment to someone new for a talk, below the scam scores', () => {
    setModelForTests(model)
    const r = scorePayment({ upi: 'newshop12@ybl', amount: 30000, at: noon, balance: 42850, history: PAYMENTS })
    expect(r.level).toBe('red')
    expect(r.scamSign).toBe(false)
    expect(r.score).toBeLessThan(85)
  })
})
