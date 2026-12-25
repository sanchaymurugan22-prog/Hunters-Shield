import { checkReceiver, isUpiId } from './upi'

describe('receiver checks', () => {
  it('knows what a UPI ID looks like', () => {
    expect(isUpiId('ravi.kumar@okhdfc')).toBe(true)
    expect(isUpiId('ravi kumar@okhdfc')).toBe(false)
    expect(isUpiId('ravi@')).toBe(false)
  })
  it('recognises trusted people, reported scams and new receivers', () => {
    expect(checkReceiver(' Ravi.Kumar@okhdfc ').kind).toBe('known')
    expect(checkReceiver('rbi.safe.acc@ybl')).toEqual({ kind: 'reported', upi: 'rbi.safe.acc@ybl', reports: 142 })
    expect(checkReceiver('someone.new@okaxis').kind).toBe('new')
    expect(checkReceiver('not an id').kind).toBe('invalid')
  })
})
