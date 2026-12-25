import { REPORTED_UPI, UPI_REGISTRY } from '../../lib/sample'

export type ScanKind = 'message' | 'link' | 'screenshot' | 'qr' | 'upi' | 'phone'
export type Verdict = 'scam' | 'suspicious' | 'safe'

/** One trick found, with the exact words that show it (so they can be highlighted). */
export interface Trick {
  key: 'rush' | 'fear' | 'fakeSite' | 'secret' | 'money' | 'callNumber' | 'reported' | 'newId' | 'remoteApp' | 'oddLink'
  words: string[]
}

export interface ScanResult {
  kind: ScanKind
  input: string
  verdict: Verdict
  /** 0–100: how sure the check is. */
  confidence: number
  /** The scam story it matches, if any. */
  pattern?: 'kyc' | 'electricity' | 'digitalArrest' | 'job' | 'prize' | 'refund' | 'customerCare'
  tricks: Trick[]
  /** For links: what we know about the website. */
  /** What the scam-message model said, 0–100, and the words that sounded most like a scam. */
  model?: { percent: number; words: string[] }
  site?: { domain: string; official: boolean; looksLike?: string; ageDays?: number; listed: boolean }
}

/** Real websites, so lookalikes can be told apart. Extended from the backend in step 14. */
const OFFICIAL: Record<string, string> = {
  'sbi.co.in': 'State Bank of India',
  'onlinesbi.sbi': 'State Bank of India',
  'hdfcbank.com': 'HDFC Bank',
  'icicibank.com': 'ICICI Bank',
  'axisbank.com': 'Axis Bank',
  'npci.org.in': 'NPCI',
  'rbi.org.in': 'Reserve Bank of India',
  'amazon.in': 'Amazon',
  'amazon.com': 'Amazon',
  'paytm.com': 'Paytm',
  'phonepe.com': 'PhonePe',
  'google.com': 'Google',
  'irctc.co.in': 'IRCTC',
  'indiapost.gov.in': 'India Post',
  'flipkart.com': 'Flipkart',
  'cybercrime.gov.in': 'National Cybercrime Portal',
  'tangedco.org': 'TANGEDCO',
}
const BRANDS: Record<string, string> = { sbi: 'State Bank of India', hdfc: 'HDFC Bank', icici: 'ICICI Bank', axis: 'Axis Bank', rbi: 'Reserve Bank of India', npci: 'NPCI', amazon: 'Amazon', paytm: 'Paytm', phonepe: 'PhonePe', flipkart: 'Flipkart', irctc: 'IRCTC', onlinesbi: 'State Bank of India', googlepay: 'Google Pay', indiapost: 'India Post' }
/** Endings that only the government or a licensed Indian bank can register. */
const PROTECTED_ENDINGS = ['.gov.in', '.nic.in', '.bank.in']
/** Endings and link shorteners scammers use most, because they are cheap or hide the real address. */
const ODD_LINK = /\.(top|xyz|click|buzz|icu|cyou|cfd|sbs|rest|monster|loan|win|vip|work|live|shop|online|site)$|^(bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|t\.ly|rb\.gy|shorturl\.at)$|^\d{1,3}(\.\d{1,3}){3}$/
/** Websites on fake-website lists (sample; from the Shared Scam List in step 19). */
const LISTED: Record<string, number> = { 'sbi-kyc-verify.in': 2, 'rbi-safe-account.com': 9, 'tneb-bill-update.in': 4 }
const REPORTED_PHONES: Record<string, number> = { '7012341180': 2, '9012342741': 14 }

const RULES: { key: Trick['key']; re: RegExp }[] = [
  { key: 'rush', re: /\b(today|tonight|immediately|urgent(ly)?|within \d+ ?(hours?|hrs|minutes?|mins)|\d+ ?hours?|last chance|now)\b/gi },
  { key: 'fear', re: /\b(block(ed)?|suspend(ed)?|disconnect(ed)?|arrest(ed)?|police|cbi|legal action|penalty|freez(e|ing)|expired?|case)\b/gi },
  { key: 'secret', re: /\b(otp|pin|cvv|password|anydesk|teamviewer|screen ?share)\b/gi },
  { key: 'money', re: /\b(refund|prize|lottery|won|winner|cashback|earn|salary|task|deposit|reward)\b/gi },
  { key: 'callNumber', re: /\b(call|contact|whatsapp)\b[^.]{0,30}?(\+?91[\s-]?)?[6-9][\dxX\s-]{8,13}/gi },
]

const PATTERNS: { pattern: NonNullable<ScanResult['pattern']>; re: RegExp }[] = [
  { pattern: 'kyc', re: /\bkyc\b/i },
  { pattern: 'electricity', re: /electricity|power|eb bill|tneb|bescom|disconnected/i },
  { pattern: 'digitalArrest', re: /cbi|police|arrest|money laundering|narcotics|customs/i },
  { pattern: 'job', re: /part[- ]?time|work from home|like videos|daily income|earn ₹?\d/i },
  { pattern: 'prize', re: /lottery|prize|won|winner|lucky draw/i },
  { pattern: 'refund', re: /refund|cashback/i },
  { pattern: 'customerCare', re: /customer care|helpline|support number/i },
]

const unique = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))]

export function domainOf(text: string): string | null {
  const m = text.match(/\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,})(\/\S*)?/i)
  if (!m) return null
  return m[1].replace(/^https?:\/\//i, '').replace(/^www\./i, '').toLowerCase()
}

/** Undoes the swaps scammers use to copy a name: amaz0n, paytrn, icıcı. */
const plainName = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/0/g, 'o').replace(/[1|ı]/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/rn/g, 'm').replace(/vv/g, 'w')

/** True when two words differ by one letter: added, missing, changed, or two neighbours swapped. */
function oneLetterOff(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const x = a.slice(i)
  const y = b.slice(i)
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}

/** The brand a website name copies, or undefined. Short names must stand on their own, so "herbicide" is not "rbi". */
function brandIn(domain: string) {
  const words = domain.split(/[.-]/).filter((w) => w.length > 1)
  const look = words.map(plainName)
  return Object.keys(BRANDS).find((b) => {
    const p = plainName(b)
    if (b.length <= 4) return [...words, ...look].some((w) => w === b || w === p || (w.length <= b.length + 6 && (w.startsWith(b) || w.endsWith(b))))
    return words.some((w) => w.includes(b)) || look.some((w) => w.includes(p) || oneLetterOff(w, p))
  })
}

function checkSite(domain: string): NonNullable<ScanResult['site']> {
  const official = Object.keys(OFFICIAL).some((d) => domain === d || domain.endsWith(`.${d}`)) || PROTECTED_ENDINGS.some((e) => domain.endsWith(e))
  const brand = official ? undefined : brandIn(domain)
  const listed = LISTED[domain] !== undefined
  return {
    domain,
    official,
    looksLike: !official && brand ? BRANDS[brand] : undefined,
    ageDays: official ? undefined : LISTED[domain],
    listed,
  }
}

/**
 * Checks a message, link, UPI ID or phone number for the signs of known scams.
 * Part A runs these clear rules on the device (nothing is sent anywhere). From step 17 the
 * text model and Gemini add to this, and the answer keeps the same shape.
 */
export function analyze(kind: ScanKind, raw: string): ScanResult {
  const input = raw.trim()
  const tricks: Trick[] = []

  if (kind === 'upi') {
    const upi = input.toLowerCase()
    const reports = REPORTED_UPI[upi] ?? UPI_REGISTRY[upi]?.reports ?? 0
    const age = UPI_REGISTRY[upi]?.ageDays
    if (reports) tricks.push({ key: 'reported', words: [upi] })
    if (age !== undefined && age < 30) tricks.push({ key: 'newId', words: [upi] })
    const verdict: Verdict = reports ? 'scam' : tricks.length ? 'suspicious' : 'safe'
    return { kind, input, verdict, confidence: reports ? 95 : 70, tricks }
  }

  if (kind === 'phone') {
    const digits = input.replace(/\D/g, '').slice(-10)
    const reports = REPORTED_PHONES[digits] ?? 0
    if (reports) tricks.push({ key: 'reported', words: [input] })
    return { kind, input, verdict: reports ? 'scam' : 'safe', confidence: reports ? 90 : 60, tricks }
  }

  for (const rule of RULES) {
    const words = unique([...input.matchAll(rule.re)].map((m) => m[0]))
    if (words.length) tricks.push({ key: rule.key, words })
  }
  const domain = domainOf(input)
  const site = domain ? checkSite(domain) : undefined
  if (site && !site.official && (site.looksLike || site.listed)) tricks.push({ key: 'fakeSite', words: [input.match(new RegExp(domain!.replace(/\./g, '\\.') + '\\S*', 'i'))?.[0] ?? domain!] })
  if (site && !site.official && ODD_LINK.test(site.domain)) tricks.push({ key: 'oddLink', words: [site.domain] })
  const pattern = PATTERNS.find((p) => p.re.test(input))?.pattern

  const weight: Record<Trick['key'], number> = { rush: 22, fear: 24, fakeSite: 38, secret: 30, money: 18, callNumber: 16, reported: 40, newId: 15, remoteApp: 30, oddLink: 30 }
  const points = tricks.reduce((s, t) => s + weight[t.key], 0) + (pattern ? 10 : 0)
  if (kind === 'link' && site?.official && !tricks.some((t) => t.key !== 'rush')) {
    return { kind, input, verdict: 'safe', confidence: 92, tricks: [], site }
  }
  // A link that only copies a known name is enough: there is no honest reason to do that.
  const copied = kind === 'link' && !!site?.looksLike
  const verdict: Verdict = points >= 60 || copied ? 'scam' : points >= 30 ? 'suspicious' : 'safe'
  const confidence = verdict === 'scam' ? Math.min(99, 60 + Math.round(points / 3)) : verdict === 'suspicious' ? 55 + Math.round(points / 4) : 80
  return { kind, input, verdict, confidence, pattern: verdict === 'safe' ? undefined : pattern, tricks, site }
}

/**
 * Joins the clear rules with the scam-message model. The model alone can only make a message "suspicious":
 * calling it a scam also needs a trick the person can see for themselves.
 */
export function withModel(result: ScanResult, m: { probability: number; words: string[] }): ScanResult {
  const percent = Math.round(m.probability * 100)
  let { verdict, confidence } = result
  if (percent >= 95 && result.tricks.length) verdict = 'scam'
  else if (percent >= 80 && verdict === 'suspicious') verdict = 'scam'
  else if (percent >= 70 && verdict === 'safe' && !result.site?.official) verdict = 'suspicious'
  if (verdict !== result.verdict) confidence = verdict === 'scam' ? Math.min(99, percent) : Math.min(80, percent)
  return { ...result, verdict, confidence, model: { percent, words: percent >= 50 ? m.words : [] } }
}

/** Adds what other people reported on the Shared Scam List: one report makes it suspicious, five or more a scam. */
export function withReports(result: ScanResult, reports: number): ScanResult {
  const scam = reports >= 5 || result.verdict === 'scam'
  const tricks = result.tricks.some((x) => x.key === 'reported') ? result.tricks : [...result.tricks, { key: 'reported' as const, words: [result.input] }]
  return { ...result, tricks, verdict: scam ? 'scam' : 'suspicious', confidence: Math.max(result.verdict === 'safe' ? 0 : result.confidence, scam ? 90 : 60) }
}

/** Splits text into plain parts and the words a trick points at, for highlighting. */
export function highlight(text: string, tricks: Trick[]) {
  const words = tricks.flatMap((t) => t.words).filter((w) => w.length > 1)
  if (!words.length) return [{ text, mark: false }]
  const alternatives = words
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|')
  const isTrick = new RegExp(`^(${alternatives})$`, 'i')
  return text
    .split(new RegExp(`(${alternatives})`, 'gi'))
    .filter(Boolean)
    .map((part) => ({ text: part, mark: isTrick.test(part) }))
}
