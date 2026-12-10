import { isEmail, isMobile, normaliseMobile } from './validation'

describe('sign-up checks', () => {
  it.each(['98765 43210', '+91 98765 43210', '09876543210', '6000000000'])('accepts mobile %s', (m) => {
    expect(isMobile(m)).toBe(true)
  })
  it.each(['12345 67890', '98765', '987654321012', 'abcdefghij'])('rejects mobile %s', (m) => {
    expect(isMobile(m)).toBe(false)
  })
  it('stores mobile numbers as 10 digits', () => {
    expect(normaliseMobile('+91 98765-43210')).toBe('9876543210')
  })
  it('checks emails', () => {
    expect(isEmail(' meena.r@email.com ')).toBe(true)
    expect(isEmail('meena.r@')).toBe(false)
  })
})
