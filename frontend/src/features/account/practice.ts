/**
 * Practice bank details. Until a licensed UPI partner bank is connected, each person gets
 * a practice account whose numbers are made from their user id, so they stay the same.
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

/** The app lock PIN is kept on this device only, as a slow salted hash (PBKDF2). */
export async function savePinHash(uid: string, pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(pin, salt)
  try {
    localStorage.setItem(`hs.pin.${uid}`, JSON.stringify({ salt: toHex(salt), hash }))
  } catch {
    /* storage blocked */
  }
}

export async function checkPin(uid: string, pin: string): Promise<boolean> {
  try {
    const saved = JSON.parse(localStorage.getItem(`hs.pin.${uid}`) ?? 'null') as { salt: string; hash: string } | null
    if (!saved) return false
    return (await derive(pin, fromHex(saved.salt))) === saved.hash
  } catch {
    return false
  }
}

async function derive(pin: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 150_000, hash: 'SHA-256' }, key, 256)
  return toHex(new Uint8Array(bits))
}

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const fromHex = (h: string) => new Uint8Array(h.match(/../g)?.map((x) => parseInt(x, 16)) ?? [])
