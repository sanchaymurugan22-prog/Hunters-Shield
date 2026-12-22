import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { getFirebase } from '../../lib/firebase'

/**
 * Who is signed in. Two ways to run:
 * - cloud: Firebase Auth (email + password, or Google), the real app.
 * - device: everything stays on this device, for the demo and for tests. No password leaves the browser.
 */
export interface AuthUser {
  uid: string
  name: string
  email: string
  verified: boolean
}

export type AuthErrorCode = 'wrong' | 'taken' | 'weak' | 'notAllowed' | 'network' | 'tooMany' | 'popup' | 'unknown'

export class AuthError extends Error {
  code: AuthErrorCode
  constructor(code: AuthErrorCode) {
    super(code)
    this.code = code
  }
}

export interface AuthClient {
  mode: 'cloud' | 'device'
  current(): AuthUser | null
  onChange(cb: (user: AuthUser | null) => void): () => void
  signUp(name: string, email: string, password: string): Promise<AuthUser>
  logIn(email: string, password: string): Promise<AuthUser>
  logInWithGoogle(): Promise<AuthUser>
  sendVerification(): Promise<void>
  /** Asks the server again whether the email link was opened. */
  refreshVerified(): Promise<boolean>
  resetPassword(email: string): Promise<void>
  logOut(): Promise<void>
}

const toUser = (u: User): AuthUser => ({ uid: u.uid, name: u.displayName ?? '', email: u.email ?? '', verified: u.emailVerified })

function mapError(e: unknown): AuthError {
  const code = (e as { code?: string })?.code ?? ''
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(code)) return new AuthError('wrong')
  if (code.includes('email-already-in-use')) return new AuthError('taken')
  if (code.includes('weak-password')) return new AuthError('weak')
  if (code.includes('operation-not-allowed') || code.includes('configuration-not-found')) return new AuthError('notAllowed')
  if (code.includes('network-request-failed')) return new AuthError('network')
  if (code.includes('too-many-requests')) return new AuthError('tooMany')
  if (code.includes('popup')) return new AuthError('popup')
  return new AuthError('unknown')
}

function cloudClient(): AuthClient {
  const fb = getFirebase()
  if (!fb) throw new Error('Firebase is not configured')
  const { auth } = fb
  const wrap = async <T>(fn: () => Promise<T>) => {
    try {
      return await fn()
    } catch (e) {
      throw e instanceof AuthError ? e : mapError(e)
    }
  }
  return {
    mode: 'cloud',
    current: () => (auth.currentUser ? toUser(auth.currentUser) : null),
    onChange: (cb) => onAuthStateChanged(auth, (u) => cb(u ? toUser(u) : null)),
    signUp: (name, email, password) =>
      wrap(async () => {
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(user, { displayName: name })
        await sendEmailVerification(user).catch(() => {})
        return { ...toUser(user), name }
      }),
    logIn: (email, password) => wrap(async () => toUser((await signInWithEmailAndPassword(auth, email, password)).user)),
    logInWithGoogle: () => wrap(async () => toUser((await signInWithPopup(auth, new GoogleAuthProvider())).user)),
    sendVerification: () =>
      wrap(async () => {
        if (auth.currentUser) await sendEmailVerification(auth.currentUser)
      }),
    refreshVerified: () =>
      wrap(async () => {
        if (!auth.currentUser) return false
        await reload(auth.currentUser)
        return auth.currentUser.emailVerified
      }),
    resetPassword: (email) => wrap(() => sendPasswordResetEmail(auth, email)),
    logOut: () => wrap(() => firebaseSignOut(auth)),
  }
}

/** Device mode keeps a hash of the password, never the password itself. */
async function hash(text: string) {
  const data = new TextEncoder().encode(`hunters-shield:${text}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const USERS = 'hs.deviceUsers'
const CURRENT = 'hs.deviceUser'
type DeviceUsers = Record<string, { uid: string; name: string; hash: string }>

function deviceClient(): AuthClient {
  const listeners = new Set<(u: AuthUser | null) => void>()
  const load = <T>(key: string, fallback: T): T => {
    try {
      return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback
    } catch {
      return fallback
    }
  }
  const save = (key: string, value: unknown) => {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage blocked */
    }
  }
  const current = () => load<AuthUser | null>(CURRENT, null)
  const set = (u: AuthUser | null) => {
    save(CURRENT, u)
    listeners.forEach((l) => l(u))
  }
  const uidFor = (email: string) => `device-${email.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
  return {
    mode: 'device',
    current,
    onChange: (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async signUp(name, email, password) {
      const users = load<DeviceUsers>(USERS, {})
      const key = email.trim().toLowerCase()
      if (users[key]) throw new AuthError('taken')
      users[key] = { uid: uidFor(key), name, hash: await hash(password) }
      save(USERS, users)
      const u = { uid: users[key].uid, name, email: key, verified: false }
      set(u)
      return u
    },
    async logIn(email, password) {
      const key = email.trim().toLowerCase()
      const found = load<DeviceUsers>(USERS, {})[key]
      if (!found || found.hash !== (await hash(password))) throw new AuthError('wrong')
      const u = { uid: found.uid, name: found.name, email: key, verified: true }
      set(u)
      return u
    },
    async logInWithGoogle() {
      throw new AuthError('notAllowed')
    },
    async sendVerification() {},
    async refreshVerified() {
      const u = current()
      if (!u) return false
      // On this device there is no email to open: verifying is a tap.
      set({ ...u, verified: true })
      return true
    },
    async resetPassword() {},
    async logOut() {
      set(null)
    },
  }
}

let client: AuthClient | null = null

/** The sign-in client for this run. Tests and the "try the demo" path use the device client. */
export function getAuthClient(): AuthClient {
  if (client) return client
  const useCloud = import.meta.env.MODE !== 'test' && getFirebase() !== null && !localStorage.getItem('hs.demo')
  client = useCloud ? cloudClient() : deviceClient()
  return client
}

/** Switch to the on-device demo (judges, no account needed) or back to the cloud. */
export function setDemoMode(on: boolean) {
  try {
    if (on) localStorage.setItem('hs.demo', '1')
    else localStorage.removeItem('hs.demo')
  } catch {
    /* ignore */
  }
  client = null
}

export function isDemoMode() {
  try {
    return localStorage.getItem('hs.demo') === '1'
  } catch {
    return false
  }
}
