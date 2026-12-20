import { analyze, domainOf, highlight } from './analyze'

const KYC = 'Dear customer, your SBI KYC has expired today. Your account will be BLOCKED in 24 hours. Update now: sbi-kyc-verify.in/update'

describe('Scam Scanner rules', () => {
  it('catches the fake KYC message and names its tricks', () => {
    const r = analyze('message', KYC)
    expect(r.verdict).toBe('scam')
    expect(r.pattern).toBe('kyc')
    expect(r.tricks.map((t) => t.key)).toEqual(expect.arrayContaining(['rush', 'fear', 'fakeSite']))
    expect(r.site).toMatchObject({ domain: 'sbi-kyc-verify.in', official: false, looksLike: 'State Bank of India', listed: true })
  })

  it('trusts the real bank website', () => {
    expect(analyze('link', 'https://www.onlinesbi.sbi/').verdict).toBe('safe')
    expect(analyze('link', 'amazon.in/orders').verdict).toBe('safe')
  })

  it('finds the electricity cut-off scam', () => {
    const r = analyze('message', 'Your electricity will be disconnected tonight at 9.30 pm. Call officer 98765 44410 immediately.')
    expect(r.verdict).toBe('scam')
    expect(r.pattern).toBe('electricity')
  })

  it('lets an ordinary message through', () => {
    expect(analyze('message', 'Hi Amma, reached Chennai safely. Will call in the evening.').verdict).toBe('safe')
  })

  it('checks UPI IDs against the reports', () => {
    expect(analyze('upi', 'rbi.safe.acc@ybl').verdict).toBe('scam')
    expect(analyze('upi', 'ravi.kumar@okhdfc').verdict).toBe('safe')
  })

  it('finds the website in a message and marks the trick words', () => {
    expect(domainOf('visit https://www.Example.co.in/x')).toBe('example.co.in')
    const parts = highlight('Pay today or be blocked', [{ key: 'rush', words: ['today'] }, { key: 'fear', words: ['blocked'] }])
    expect(parts.filter((p) => p.mark).map((p) => p.text)).toEqual(['today', 'blocked'])
  })
})
