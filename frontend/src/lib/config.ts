import { z } from 'zod'
import { DEFAULT_FIREBASE_CONFIG } from './firebase.config'

/** Where the backend runs in production (Render Blueprint in backend/render.yaml). */
export const PRODUCTION_API = 'https://hunters-shield-api.onrender.com'

type FirebaseDefaults = Record<keyof typeof DEFAULT_FIREBASE_CONFIG, string>

/**
 * All browser-side settings come from Vite env variables (frontend/.env.local).
 * Firebase web config values are public identifiers, not secrets; security comes from
 * Firebase Auth + Firestore/Storage security rules. Real secrets (Gemini key, bank keys)
 * live only on the backend.
 */
const schema = z.object({
  appEnv: z.enum(['local', 'staging', 'production']).default('local'),
  apiBaseUrl: z.url().default('http://localhost:8000'),
  firebase: z
    .object({
      apiKey: z.string().min(1),
      authDomain: z.string().min(1),
      projectId: z.string().min(1),
      storageBucket: z.string().min(1),
      messagingSenderId: z.string().min(1),
      appId: z.string().min(1),
    })
    .nullable(),
  useEmulators: z.boolean().default(false),
})

export type AppConfig = z.infer<typeof schema>

function readFirebase(env: ImportMetaEnv, defaults: FirebaseDefaults | null) {
  const values = {
    apiKey: env.VITE_FIREBASE_API_KEY || defaults?.apiKey,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || defaults?.authDomain,
    projectId: env.VITE_FIREBASE_PROJECT_ID || defaults?.projectId,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || defaults?.storageBucket,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaults?.messagingSenderId,
    appId: env.VITE_FIREBASE_APP_ID || defaults?.appId,
  }
  // With no defaults and no env values, the app runs without Firebase instead of crashing.
  return Object.values(values).every(Boolean) ? (values as Record<keyof typeof values, string>) : null
}

/**
 * The live site talks to the backend on Render unless told otherwise. A developer's own
 * .env.local often points at localhost; that address must never end up in a published build.
 */
function apiAddress(env: ImportMetaEnv) {
  const set = env.VITE_API_BASE_URL
  if (!env.PROD) return set || undefined
  return set && !/^https?:\/\/(localhost|127\.|\[::1\])/i.test(set) ? set : PRODUCTION_API
}

export function loadConfig(
  env: ImportMetaEnv = import.meta.env,
  firebaseDefaults: FirebaseDefaults | null = DEFAULT_FIREBASE_CONFIG,
): AppConfig {
  return schema.parse({
    appEnv: env.VITE_APP_ENV || undefined,
    apiBaseUrl: apiAddress(env),
    firebase: readFirebase(env, firebaseDefaults),
    useEmulators: env.VITE_USE_FIREBASE_EMULATORS === 'true',
  })
}

export const config = loadConfig()
