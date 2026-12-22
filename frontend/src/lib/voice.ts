/**
 * Voice in and out, using the browser's own speech (free, works on Android Chrome and desktop Chrome).
 * Indian-language voices depend on the device; Bhashini voices replace this once its access is approved.
 */
const LOCALE: Record<string, string> = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', bn: 'bn-IN', mr: 'mr-IN' }

export const voiceLocale = (lang: string) => LOCALE[lang] ?? 'en-IN'

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speak(text: string, lang = 'en') {
  if (!canSpeak()) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voiceLocale(lang)
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === u.lang)
  if (voice) u.voice = voice
  u.rate = 0.95
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}

interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

function recognitionClass(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function canListen() {
  return typeof window !== 'undefined' && recognitionClass() !== null
}

/** Listens once and returns what was said, or null if nothing was understood. */
export function listen(lang = 'en'): Promise<string | null> {
  const Rec = recognitionClass()
  if (!Rec) return Promise.resolve(null)
  return new Promise((resolve) => {
    const rec = new Rec()
    rec.lang = voiceLocale(lang)
    rec.interimResults = false
    rec.maxAlternatives = 1
    let heard: string | null = null
    rec.onresult = (e) => {
      heard = e.results[0]?.[0]?.transcript ?? null
    }
    rec.onerror = () => resolve(null)
    rec.onend = () => resolve(heard)
    rec.start()
  })
}
