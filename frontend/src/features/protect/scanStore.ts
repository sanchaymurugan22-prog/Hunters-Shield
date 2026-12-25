import type { ScanResult } from './analyze'

/** The last check, so the result screen can be reopened or shared within this tab. */
const KEY = 'hs.scan'

export function saveScan(result: ScanResult) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(result))
  } catch {
    /* ignore */
  }
}

/** When a scam was last found here. A payment in the next half hour is riskier: the Shield Score uses this. */
const SEEN = 'hs.scamSeen'

export function rememberScam(at = Date.now()) {
  try {
    localStorage.setItem(SEEN, String(at))
  } catch {
    /* ignore */
  }
}

export function scamSeenRecently(now: Date) {
  try {
    const ago = now.getTime() - Number(localStorage.getItem(SEEN) ?? 0)
    return ago > -60_000 && ago < 30 * 60_000
  } catch {
    return false
  }
}

export function readScan(): ScanResult | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ScanResult | null
  } catch {
    return null
  }
}

export const SAMPLE_MESSAGE =
  'Dear customer, your SBI KYC has expired today. Your account will be BLOCKED in 24 hours. Update now: sbi-kyc-verify.in/update'

export const RECENT_CHECKS = [
  { key: 'electricity', kind: 'message', verdict: 'scam', date: '2026-12-08' },
  { key: 'amazon', kind: 'link', verdict: 'safe', date: '2026-12-05' },
  { key: 'phone', kind: 'phone', verdict: 'suspicious', date: '2026-12-02' },
] as const

/** Speak text with the browser's voice (Bhashini voices in step 18). */
export function speak(text: string, lang = 'en-IN') {
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}
