/**
 * Firebase web config for the "hunters-shield" project (Project settings > Your apps > Hunters Shield).
 *
 * These values identify the project to Google; they are not secrets and are meant to ship in the
 * browser bundle. Data is protected by Firebase Auth plus the Firestore/Storage security rules in
 * /firebase. Any value can be overridden with the matching VITE_FIREBASE_* variable (for example to
 * point a developer at a separate test project).
 */
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCudIuX4WwvM5ydy_P5YXPrksgFPpset1o',
  authDomain: 'hunters-shield.firebaseapp.com',
  projectId: 'hunters-shield',
  storageBucket: 'hunters-shield.firebasestorage.app',
  messagingSenderId: '223413926706',
  appId: '1:223413926706:web:01f7a79aa95f3beeae752b',
} as const
