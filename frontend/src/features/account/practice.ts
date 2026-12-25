/**
 * Practice bank details. Until a licensed UPI partner bank is connected, each person gets
 * practice accounts whose numbers are made from their user id, so they stay the same.
 */
export function practiceLast4(uid: string) {
  let h = 0
  for (const c of uid) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return String(1000 + (h % 9000))
}

export function practiceUpi(name: string, last4: string) {
  const first = name.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'
  return `${first}.${last4}@hshield`
}

/**
 * PINs are kept on this device only, as a slow salted hash (PBKDF2): the PIN itself is never saved or sent.
 * `app` opens Hunter's Shield; `upi.<account>` approves payments from one practice bank account.
 */
export type PinName = 'app' | `upi.${string}`

/** The ready-made demo account can't set its own PINs, so it has one that is shown on screen. */
export const DEMO_UPI_PIN = '123456'
const isDemoPin = (uid: string, name: PinName) => uid === 'device-demo' && name !== 'app'

const pinKey = (uid: string, name: PinName) => (name === 'app' ? `hs.pin.${uid}` : `hs.pin.${uid}.${name}`)
const triesKey = (uid: string, name: PinName) => `hs.tries.${uid}.${name}`

/** After this many wrong PINs in a row the person waits before trying again. */
export const MAX_TRIES = 5
export const WAIT_SECONDS = 30

export async function savePinHash(uid: string, pin: string, name: PinName = 'app') {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(pin, salt)
  try {
    localStorage.setItem(pinKey(uid, name), JSON.stringify({ salt: toHex(salt), hash }))
    localStorage.removeItem(triesKey(uid, name))
  } catch {
    /* storage blocked */
  }
}

export function hasPin(uid: string, name: PinName = 'app') {
  if (isDemoPin(uid, name)) return true
  try {
    return localStorage.getItem(pinKey(uid, name)) !== null
  } catch {
    return false
  }
}

export function forgetPin(uid: string, name: PinName = 'app') {
  try {
    localStorage.removeItem(pinKey(uid, name))
    localStorage.removeItem(triesKey(uid, name))
  } catch {
    /* storage blocked */
  }
}

export async function checkPin(uid: string, pin: string, name: PinName = 'app'): Promise<boolean> {
  if (isDemoPin(uid, name)) return pin === DEMO_UPI_PIN
  try {
    const saved = JSON.parse(localStorage.getItem(pinKey(uid, name)) ?? 'null') as { salt: string; hash: string } | null
    if (!saved) return false
    return (await derive(pin, fromHex(saved.salt))) === saved.hash
  } catch {
    return false
  }
}

function readTries(uid: string, name: PinName): { n: number; until: number } {
  try {
    return (JSON.parse(localStorage.getItem(triesKey(uid, name)) ?? 'null') as { n: number; until: number }) ?? { n: 0, until: 0 }
  } catch {
    return { n: 0, until: 0 }
  }
}

/** Seconds left to wait after too many wrong PINs (0 = can try now). */
export const waitLeft = (uid: string, name: PinName) => Math.max(0, Math.ceil((readTries(uid, name).until - Date.now()) / 1000))

/** Checks a PIN and counts wrong tries, so nobody can sit and guess. The count survives closing the app. */
export async function tryPin(uid: string, pin: string, name: PinName = 'app'): Promise<{ ok: boolean; wait: number; left: number }> {
  const wait = waitLeft(uid, name)
  if (wait) return { ok: false, wait, left: 0 }
  const ok = await checkPin(uid, pin, name)
  let { n } = readTries(uid, name)
  n = ok ? 0 : n + 1
  const stop = n >= MAX_TRIES
  try {
    if (ok) localStorage.removeItem(triesKey(uid, name))
    else localStorage.setItem(triesKey(uid, name), JSON.stringify({ n: stop ? 0 : n, until: stop ? Date.now() + WAIT_SECONDS * 1000 : 0 }))
  } catch {
    /* storage blocked */
  }
  return { ok, wait: stop ? WAIT_SECONDS : 0, left: MAX_TRIES - n }
}

async function derive(pin: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 150_000, hash: 'SHA-256' }, key, 256)
  return toHex(new Uint8Array(bits))
}

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const fromHex = (h: string) => new Uint8Array(h.match(/../g)?.map((x) => parseInt(x, 16)) ?? [])
