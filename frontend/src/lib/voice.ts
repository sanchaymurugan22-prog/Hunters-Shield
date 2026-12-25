import { DeviceVoice, isAndroidApp } from './native'

/** In the Android app the phone itself speaks and listens. */
let phoneListens = false
if (isAndroidApp()) void DeviceVoice.info().then((i) => (phoneListens = i.listen)).catch(() => {})

/**
 * Voice in and out, using the browser's own speech (free, works on Android Chrome and desktop Chrome).
 * Indian-language voices depend on the device; Bhashini voices replace this once its access is approved.
 */
const LOCALE: Record<string, string> = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', bn: 'bn-IN', mr: 'mr-IN' }

export const voiceLocale = (lang: string) => LOCALE[lang] ?? 'en-IN'

export function canSpeak() {
  return isAndroidApp() || (typeof window !== 'undefined' && 'speechSynthesis' in window)
}

/** Says it aloud. Resolves when it has finished, so the app can start listening. */
export function speak(text: string, lang = 'en'): Promise<void> {
  if (isAndroidApp()) return DeviceVoice.speak({ text, lang: voiceLocale(lang) }).catch(() => {})
  if (!canSpeak()) return Promise.resolve()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voiceLocale(lang)
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === u.lang)
  if (voice) u.voice = voice
  u.rate = 0.95
  return new Promise((resolve) => {
    // Some phones never say that they have finished, so there is a longest wait too.
    const timer = setTimeout(resolve, 2500 + text.length * 110)
    u.onend = u.onerror = () => {
      clearTimeout(timer)
      resolve()
    }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  })
}

export function stopSpeaking() {
  if (isAndroidApp()) void DeviceVoice.stopSpeaking().catch(() => {})
  else if (canSpeak()) window.speechSynthesis.cancel()
}

interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  start(): void
  stop(): void
}

function recognitionClass(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function canListen() {
  return typeof window !== 'undefined' && (isAndroidApp() ? phoneListens : recognitionClass() !== null)
}

/** What was heard, and two small hints about how it was said. The sound itself never leaves the phone. */
export interface Heard {
  text: string
  /** Seconds before the person started to answer. */
  pause: number
  /** Words per second. */
  pace: number
}

let current: Recognition | null = null

/** Stops listening, for example when the person starts typing instead. */
export function stopListening() {
  if (isAndroidApp()) void DeviceVoice.stopListening().catch(() => {})
  current?.stop()
  current = null
}

/** Listens once and returns what was said, or null if nothing was understood. */
export function listenClosely(lang = 'en'): Promise<Heard | null> {
  if (isAndroidApp())
    return DeviceVoice.listen({ lang: voiceLocale(lang) })
      .then((h) => (h.text ? { text: h.text, pause: h.pause ?? 0, pace: h.seconds ? h.text.trim().split(/\s+/).length / Math.max(0.5, h.seconds) : 0 } : null))
      .catch(() => null)
  const Rec = recognitionClass()
  if (!Rec) return Promise.resolve(null)
  stopListening()
  return new Promise((resolve) => {
    const rec = new Rec()
    current = rec
    rec.lang = voiceLocale(lang)
    rec.interimResults = false
    rec.maxAlternatives = 1
    const start = Date.now()
    let spoke = 0
    let quiet = 0
    let heard: string | null = null
    rec.onspeechstart = () => {
      spoke ||= Date.now()
    }
    rec.onspeechend = () => {
      quiet = Date.now()
    }
    rec.onresult = (e) => {
      heard = e.results[0]?.[0]?.transcript ?? null
    }
    rec.onerror = () => resolve(null)
    rec.onend = () => {
      if (current === rec) current = null
      if (!heard) return resolve(null)
      const seconds = Math.max(0.5, ((quiet || Date.now()) - (spoke || start)) / 1000)
      resolve({ text: heard, pause: spoke ? (spoke - start) / 1000 : 0, pace: spoke ? heard.trim().split(/\s+/).length / seconds : 0 })
    }
    try {
      rec.start()
    } catch {
      resolve(null)
    }
  })
}

export const listen = (lang = 'en') => listenClosely(lang).then((h) => h?.text ?? null)
