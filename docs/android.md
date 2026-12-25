# Hunter's Shield Android app

The Android app is the same web app inside a native shell (Capacitor), plus a native plugin,
**CallGuard** (`frontend/android/app/src/main/java/app/huntersshield/android/`):

| What | How | Android version |
|---|---|---|
| Know when a call is on | `TelecomManager.isInManagedCall()` for phone calls (asks for phone-state permission), the phone's sound mode for WhatsApp and video calls | 8.0+ |
| Cut the call before the check ("Cut the call and check"), and when Guardian stops a scam | `TelecomManager.endCall()` (asks for call-answering permission) | 9.0+; some phones refuse, then the app asks the person to hang up |
| Speak and listen | **DeviceVoice**: the phone's own speech services (the browser inside an Android app has none) | 8.0+ |
| Open with a fingerprint or face | **AppLock**: Android's own box | 9.0+ |
| Reject calls from reported scam numbers before they ring | `CallScreeningService`, after the person gives the app the call-screening role in Settings | 10+ |

Putting a call **on hold** is only possible for the phone's own dialer app, so the app asks to cut the call instead. WhatsApp and other
internet calls can be seen but not cut by another app: the person hangs up and the check starts by itself.

## Build the app (on the laptop)

1. Install **Android Studio** from <https://developer.android.com/studio> (free). It brings the
   Android SDK the build needs. Open it once and let it finish setting up.
2. In `Final Product\frontend`, run:
   ```
   npm run android:build
   ```
   This builds the web app, copies it into the Android project, and builds the app.
3. The app file is at `frontend\android\app\build\outputs\apk\debug\app-debug.apk`.
   Copy it to an Android phone and open it to install (allow "install unknown apps" when asked).

To change the app in Android Studio: `npm run android:open`.

After changing the web app, run `npm run android:sync` so the Android app gets the new version.
