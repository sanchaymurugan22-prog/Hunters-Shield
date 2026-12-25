import { checkNeeded, noteProblem, sentToday } from './checks'
import { guardianRules, isScamStory } from './guardianRules'

const now = new Date('2026-12-25T18:00:00+05:30')
const sent = (amount: number, at: string, upi = 'amma@oksbi') => ({ upi, amount, at, status: 'safe' as const })

describe('which check a payment gets', () => {
  it('starts the voice check at ₹5,000, for anyone', () => {
    expect(checkNeeded(4999, 0)).toBe('light')
    expect(checkNeeded(5000, 0)).toBe('big')
  })
  it('counts small payments to one person on the same day', () => {
    const history = [sent(3000, '2026-12-25T09:00:00+05:30'), sent(4000, '2026-12-24T09:00:00+05:30'), sent(900, '2026-12-25T10:00:00+05:30', 'shop@ybl')]
    expect(sentToday(history, 'AMMA@oksbi', now)).toBe(3000)
    expect(checkNeeded(1999, 3000)).toBe('light')
    expect(checkNeeded(2000, 3000)).toBe('split')
  })
  it('lets people make it stricter, never weaker', () => {
    expect(checkNeeded(2500, 0, 2000)).toBe('big')
    expect(checkNeeded(6000, 0, 50000)).toBe('big')
  })
})

describe('the note', () => {
  it('needs real words', () => {
    for (const bad of ['', '  ', '.', 'ok', 'aaaa', '123']) expect(noteProblem(bad)).toBe('short')
    for (const good of ['rent', 'ok lunch', 'வாடகை', 'किराया']) expect(noteProblem(good)).toBeNull()
    expect(noteProblem('my upi pin 123456')).toBe('secret')
  })
})

describe('what a scam story sounds like', () => {
  it('hears a scam', () => {
    for (const s of ['CBI officer called me', 'they said don’t worry, KYC update', 'he told me to send it now', 'I won a lottery', 'போலீஸ் கேட்டாங்க']) expect(isScamStory(s)).toBe(true)
  })
  it('does not stop honest people', () => {
    for (const s of ['No one called me, it is for rent', 'My landlord asked me to pay the rent', 'wonderful wedding gift', 'I am buying a laptop, nobody told me to']) expect(isScamStory(s)).toBe(false)
  })
  it('asks once more when a family reason comes with pressure', () => {
    expect(guardianRules(['fees', 'my son asked me to send it, urgent'], 20)).toBe('ask')
    expect(guardianRules(['fees', 'my son asked me to send it, urgent', 'I met him, it is for his college'], 20)).toBe('safe')
  })
})
