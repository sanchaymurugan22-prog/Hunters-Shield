import i18n from '../../i18n'
import { AppLock, isAndroidApp } from '../../lib/native'

/**
 * Fingerprint or face unlock, using the phone's own screen lock through the browser (WebAuthn).
 * The fingerprint never leaves the phone and we never see it: the phone only says "yes, it's them".
 */
const box = () => ({ title: i18n.t('app.name'), cancel: i18n.t('lock.usePin') })
const key = (uid: string) => `hs.bio.${uid}`
const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n))
const toText = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)))
const fromText = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export async function canUseBiometric() {
  try {
    if (isAndroidApp()) return (await AppLock.available()).available
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

export function hasBiometric(uid: string) {
  try {
    return localStorage.getItem(key(uid)) !== null
  } catch {
    return false
  }
}

export function forgetBiometric(uid: string) {
  try {
    localStorage.removeItem(key(uid))
  } catch {
    /* storage blocked */
  }
}

/** Asks for the fingerprint or face once and remembers this phone. False if the person said no. */
export async function turnOnBiometric(uid: string, name: string): Promise<boolean> {
  try {
    if (isAndroidApp()) {
      const { ok } = await AppLock.ask(box())
      if (ok) localStorage.setItem(key(uid), 'phone')
      return ok
    }
    const made = (await navigator.credentials.create({
      publicKey: {
        challenge: bytes(32),
        rp: { name: "Hunter's Shield" },
        user: { id: bytes(16), name: name || 'me', displayName: name || 'me' },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null
    if (!made) return false
    localStorage.setItem(key(uid), toText(made.rawId))
    return true
  } catch {
    return false
  }
}

export async function askBiometric(uid: string): Promise<boolean> {
  try {
    const id = localStorage.getItem(key(uid))
    if (!id) return false
    if (isAndroidApp()) return (await AppLock.ask(box())).ok
    const got = await navigator.credentials.get({
      publicKey: { challenge: bytes(32), allowCredentials: [{ type: 'public-key', id: fromText(id) }], userVerification: 'required', timeout: 60_000 },
    })
    return !!got
  } catch {
    return false
  }
}
