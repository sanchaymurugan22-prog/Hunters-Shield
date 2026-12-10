import { z } from 'zod'

/**
 * All browser-side settings come from Vite env variables (apps/web/.env.local).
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

function readFirebase(env: ImportMetaEnv) {
  const values = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  }
  // Until Firebase is set up (step 3), the app runs without it instead of crashing.
  return Object.values(values).every(Boolean) ? values : null
}

export function loadConfig(env: ImportMetaEnv = import.meta.env): AppConfig {
  return schema.parse({
    appEnv: env.VITE_APP_ENV || undefined,
    apiBaseUrl: env.VITE_API_BASE_URL || undefined,
    firebase: readFirebase(env),
    useEmulators: env.VITE_USE_FIREBASE_EMULATORS === 'true',
  })
}

export const config = loadConfig()
