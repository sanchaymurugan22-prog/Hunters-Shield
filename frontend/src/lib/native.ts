import { Capacitor, registerPlugin } from '@capacitor/core'

/** A call going on right now. `internet` is WhatsApp or a video call: it can be seen, but only the person can cut it. */
export interface LiveCall {
  kind: 'none' | 'phone' | 'internet'
  held: boolean
}
export const NO_CALL: LiveCall = { kind: 'none', held: false }

/** The phone's own voice, for the Android app (its built-in browser has none). */
interface DeviceVoicePlugin {
  info(): Promise<{ listen: boolean }>
  speak(o: { text: string; lang: string }): Promise<void>
  stopSpeaking(): Promise<void>
  listen(o: { lang: string }): Promise<{ text: string; pause?: number; seconds?: number }>
  stopListening(): Promise<void>
}
export const DeviceVoice = registerPlugin<DeviceVoicePlugin>('DeviceVoice')

/** The phone's fingerprint or face box, for the Android app. */
interface AppLockPlugin {
  available(): Promise<{ available: boolean }>
  ask(o: { title: string; cancel: string }): Promise<{ ok: boolean }>
}
export const AppLock = registerPlugin<AppLockPlugin>('AppLock')

/** The native CallGuard plugin in the Android app (frontend/android/.../CallGuardPlugin.java). */
interface CallGuardPlugin {
  isOnCall(): Promise<{ onCall: boolean; allowed: boolean }>
  callState(): Promise<LiveCall>
  endCall(): Promise<{ ended: boolean }>
  setBlockedNumbers(options: { numbers: string[] }): Promise<{ count: number }>
  requestScreening(): Promise<{ granted: boolean }>
}

const CallGuard = registerPlugin<CallGuardPlugin>('CallGuard')

/** True inside the Android app; false on the website. */
export const isAndroidApp = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

/** Whether a phone call is going on right now. Always false on the website, which can't know. */
export async function onCallNow(): Promise<boolean> {
  if (!isAndroidApp()) return false
  return CallGuard.isOnCall()
    .then((r) => r.onCall)
    .catch(() => false)
}

/** The call going on now, without asking for anything. Always "none" on the website. */
export async function liveCall(): Promise<LiveCall> {
  if (!isAndroidApp()) return NO_CALL
  return CallGuard.callState().catch(() => NO_CALL)
}

/** Ends the current call. Returns false where Android doesn't allow it; then the person hangs up. */
export async function endCallNow(): Promise<boolean> {
  if (!isAndroidApp()) return false
  return CallGuard.endCall()
    .then((r) => r.ended)
    .catch(() => false)
}

/** Keeps the phone's list of numbers to reject in step with the Shared Scam List. */
export async function blockScamNumbers(numbers: string[]) {
  if (!isAndroidApp()) return
  await CallGuard.setBlockedNumbers({ numbers }).catch(() => {})
}

export async function turnOnCallScreening(): Promise<boolean> {
  if (!isAndroidApp()) return false
  return CallGuard.requestScreening()
    .then((r) => r.granted)
    .catch(() => false)
}
