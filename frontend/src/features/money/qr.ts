/** The parts of a UPI payment QR (upi://pay?pa=...&pn=...&am=...) that the QR Check looks at. */
export interface UpiQr {
  pa: string
  pn?: string
  am?: string
  raw: string
}

export function parseUpiQr(text: string): UpiQr | null {
  try {
    const url = new URL(text.trim())
    if (url.protocol !== 'upi:' || !/^\/?\/?pay$/i.test(url.host + url.pathname)) return null
    const pa = url.searchParams.get('pa')
    if (!pa) return null
    return { pa, pn: url.searchParams.get('pn') ?? undefined, am: url.searchParams.get('am') ?? undefined, raw: text }
  } catch {
    return null
  }
}

/** Address of the QR Check screen for a scanned code. */
export function qrCheckLink(qr: UpiQr) {
  const params = new URLSearchParams({ pa: qr.pa })
  if (qr.pn) params.set('pn', qr.pn)
  if (qr.am) params.set('am', qr.am)
  return `/pay/qr-check?${params}`
}

/** The browser's built-in QR reader, where it exists (Chrome on Android, some desktop browsers). */
interface Detector {
  detect(source: CanvasImageSource | ImageBitmap): Promise<{ rawValue: string }[]>
}

export function qrDetector(): Detector | null {
  const Ctor = (globalThis as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector
  return Ctor ? new Ctor({ formats: ['qr_code'] }) : null
}

/** A sample code for trying the flow on browsers without a QR reader. */
export const SAMPLE_QR = 'upi://pay?pa=annastores@ybl&pn=Anna%20Stores&cu=INR'

/** The standard UPI "pay me" link that every UPI app understands. */
export function upiPayLink(upi: string, name: string, amount?: number) {
  const params = new URLSearchParams({ pa: upi, pn: name, cu: 'INR' })
  if (amount) params.set('am', amount.toFixed(2))
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`
}
