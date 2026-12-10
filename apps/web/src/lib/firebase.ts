import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { config } from './config'

export interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let services: FirebaseServices | null | undefined

/** Returns Firebase services, or null while Firebase is not configured yet. */
export function getFirebase(): FirebaseServices | null {
  if (services !== undefined) return services
  if (!config.firebase) {
    services = null
    return services
  }
  const app = initializeApp(config.firebase)
  const auth = getAuth(app)
  const db = getFirestore(app)
  if (config.useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  services = { app, auth, db }
  return services
}
