import { parseUpiQr, qrCheckLink } from './qr'

describe('UPI QR codes', () => {
  it('reads the receiver, name and amount', () => {
    const qr = parseUpiQr('upi://pay?pa=annastores@ybl&pn=Anna%20Stores&am=240&cu=INR')
    expect(qr).toMatchObject({ pa: 'annastores@ybl', pn: 'Anna Stores', am: '240' })
    expect(qrCheckLink(qr!)).toBe('/pay/qr-check?pa=annastores%40ybl&pn=Anna+Stores&am=240')
  })
  it('ignores codes that are not UPI payments', () => {
    expect(parseUpiQr('https://example.com/pay')).toBeNull()
    expect(parseUpiQr('upi://pay?pn=NoReceiver')).toBeNull()
    expect(parseUpiQr('hello')).toBeNull()
  })
})
