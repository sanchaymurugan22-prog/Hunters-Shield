import { scorePayment } from './score'

const day = new Date('2026-12-10T10:14:00+05:30')
const night = new Date('2026-12-10T23:40:00+05:30')

describe('Shield Score (Part A rules)', () => {
  it('lets a usual payment to a trusted person straight through', () => {
    const r = scorePayment({ upi: 'ravi.kumar@okhdfc', amount: 1500, at: day })
    expect(r.level).toBe('green')
    expect(r.score).toBeLessThan(15)
    expect(r.good).toContain('paidBefore')
  })

  it('asks first for a late-night payment to someone paid only once', () => {
    const r = scorePayment({ upi: 'ganeshsweets@paytm', amount: 900, at: night })
    expect(r.level).toBe('amber')
    expect(r.score).toBe(46)
    expect(r.reasons.map((x) => x.key)).toEqual(['firstTimeReceiver', 'lateNight'])
  })

  it('calls in Hunter Guardian for the digital-arrest pattern', () => {
    const r = scorePayment({ upi: 'rbi.safe.acc@ybl', amount: 48000, at: day, onUnknownCall: true })
    expect(r.level).toBe('red')
    expect(r.reasons.slice(0, 2)).toEqual([
      { key: 'reportedUpi', points: 40 },
      { key: 'reportedCall', points: 32 },
    ])
  })

  it('asks about a bigger payment to a new shop, without calling it a scam', () => {
    const r = scorePayment({ upi: 'newshop12@ybl', amount: 9000, at: day, checkAbove: 5000 })
    expect(r.level).toBe('amber')
    expect(r.scamSign).toBe(false)
  })

  it('never calls a brand name with "rbi" inside it an authority', () => {
    const r = scorePayment({ upi: 'herbicides@ybl', amount: 300, at: day })
    expect(r.reasons.map((x) => x.key)).not.toContain('authorityName')
  })
})
