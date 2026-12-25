/** Indian rupees with Indian digit grouping: ₹42,850.00 or ₹48,000. */
export function rupees(amount: number, { paise = false }: { paise?: boolean } = {}) {
  // Never round someone's money: ₹10.50 is not ₹11.
  const show = paise || !Number.isInteger(amount)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: show ? 2 : 0,
    maximumFractionDigits: show ? 2 : 0,
  }).format(amount)
}

/** "+₹5,000" for money in, "−₹2,000" for money out (a real minus sign). */
export function signedRupees(amount: number, direction: 'in' | 'out') {
  return `${direction === 'in' ? '+' : '−'}${rupees(amount)}`
}

/** Dates and times in the Indian style of each language: "8 December", not "December 8". */
export const localeFor = (lang: string) => `${lang.split('-')[0]}-IN`

const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

/** "Today", "Yesterday" or "8 December", in the person's language, India time. */
export function dayLabel(iso: string, lang: string, now = new Date()) {
  const d = new Date(iso)
  const yesterday = new Date(now.getTime() - 86_400_000)
  const rtf = new Intl.RelativeTimeFormat(localeFor(lang), { numeric: 'auto' })
  if (dayKey(d) === dayKey(now)) return capitalise(rtf.format(0, 'day'))
  if (dayKey(d) === dayKey(yesterday)) return capitalise(rtf.format(-1, 'day'))
  return d.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })
}

/** "11:42" in India time. */
export const timeOf = (iso: string, lang: string) =>
  new Date(iso).toLocaleTimeString(localeFor(lang), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })

/** "10 Dec, 11:42" */
export const shortDateTime = (iso: string, lang: string) =>
  `${new Date(iso).toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}, ${timeOf(iso, lang)}`

const capitalise = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

/** Morning, afternoon or evening, by India time. */
export function partOfDay(now = new Date()): 'morning' | 'afternoon' | 'evening' {
  const hour = Number(now.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }))
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
}
