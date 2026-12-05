# Hunter's Shield — Firebase Setup Guide

## Existing Firebase Project
- **Project Name:** Hunters Shield
- **Project ID:** `hunters-shield`
- **Hosting Site:** `hunters-shield`
- **Enabled Providers:** Email/Password, Google Sign-In
- **Database:** Cloud Firestore `(default)`

## 1. Frontend Configuration (`Final product/frontend/.env`)
Copy `Final product/frontend/.env.example` to `Final product/frontend/.env` and populate from Firebase Console → Project Settings → Your Apps → Web App (`Hunters Shield`):

- `VITE_API_BASE_URL=http://localhost:8000/api/v1` (or your Render URL in production)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN=hunters-shield.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID=hunters-shield`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_RECAPTCHA_SITE_KEY` (optional, for App Check)
- `VITE_DEV_DEMO_AUTH=false` (set `false` in production builds)

## 2. Backend Configuration (`Final product/backend/.env`)
- `FIREBASE_PROJECT_ID=hunters-shield`
- `GOOGLE_APPLICATION_CREDENTIALS` (local path to service account JSON, **never commit to Git**) or `FIREBASE_SERVICE_ACCOUNT_JSON` (for Render)
- `FIREBASE_AUTH_REQUIRED=true`
- `DEV_ALLOW_MOCK_AUTH=false` in production

## 3. Firestore & Storage Security Rules
Rules files live in:
- `Final product/firestore.rules`
- `Final product/firestore.indexes.json`
- `Final product/storage.rules`

Every user collection (`users`, `user_preferences`, `user_activity`, `scam_assessments`, `fraud_assessments`, `transaction_records`, `security_events`, `user_reports`) enforces `request.auth.uid == userId` and explicitly rejects documents containing secret fields (`upiPin`, `pin`, `otp`, `password`, `cvv`, `mpin`).

## 4. Firebase App Check Activation
1. Register your web app with reCAPTCHA v3 in Firebase Console → App Check.
2. Add `VITE_FIREBASE_RECAPTCHA_SITE_KEY` to `frontend/.env`.
3. Once verified in staging, set `FIREBASE_APP_CHECK_ENABLED=true` on the FastAPI backend.
