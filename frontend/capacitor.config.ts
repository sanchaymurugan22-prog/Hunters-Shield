import type { CapacitorConfig } from '@capacitor/cli'

/**
 * The Android app: the same Hunter's Shield web app inside a native shell, plus a small native
 * plugin (CallGuard) that can tell when a call is on and end it when Hunter Guardian stops a scam.
 * Build: npm run android:build (needs Android Studio, see docs/android.md).
 */
const config: CapacitorConfig = {
  appId: 'app.huntersshield.android',
  appName: "Hunter's Shield",
  webDir: 'dist',
  android: { allowMixedContent: false },
}

export default config
