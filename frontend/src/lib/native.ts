import { Capacitor, registerPlugin } from '@capacitor/core'

/** The native CallGuard plugin in the Android app (frontend/android/.../CallGuardPlugin.java). */
interface CallGuardPlugin {
  isOnCall(): Promise<{ onCall: boolean; allowed: boolean }>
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
