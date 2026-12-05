# Hunter's Shield — Deployment Guide

## 1. Backend Deployment (Render)
Configuration: `Final product/render.yaml`
- **Root Directory:** `Final product/backend`
- **Python Version:** `3.14.10` (must match V3 `.pkl` runtime)
- **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check:** `/api/v1/health`

Required Render Environment Variables:
- `APP_ENV=production`
- `ML_ARTIFACT_SOURCE=packaged` (uses `app/ml/packaged_v3/` with SHA-256 verification)
- `ALLOWED_ORIGINS=https://hunters-shield.web.app,https://hunters-shield.firebaseapp.com`
- `FIREBASE_PROJECT_ID=hunters-shield`
- `FIREBASE_SERVICE_ACCOUNT_JSON=<paste service account JSON>`
- `FIREBASE_AUTH_REQUIRED=true`
- `DEV_ALLOW_MOCK_AUTH=false`

## 2. Frontend Deployment (Firebase Hosting)
Configuration: `Final product/firebase.json` and `.firebaserc` (site: `hunters-shield`).

```powershell
cd "Final product\frontend"
npm ci
npm run build
cd ..
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore:rules,firestore:indexes,storage
```

Verify `VITE_API_BASE_URL` points to your deployed Render HTTPS URL and `VITE_DEV_DEMO_AUTH=false` before running `npm run build` for production.
