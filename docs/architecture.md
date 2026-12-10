# Architecture

## Parts

| Part | Folder | Technology | Hosted on |
|---|---|---|---|
| Web app (laptop + phone browser, installable PWA) | `frontend/` | React 19, Vite, TypeScript, Tailwind CSS 4, React Router, TanStack Query, i18next | Firebase Hosting |
| Backend API | `backend/` | Python 3.12, FastAPI, Pydantic | Render (staging); India region before launch |
| Sign-in, database, files | `firebase/` | Firebase Authentication, Cloud Firestore (asia-south1), Cloud Storage | Firebase |
| ML system (step 16) | `ML System` folder, next to `Final Product` | pandas, LightGBM/XGBoost, scikit-learn, NetworkX, SHAP | Trained on Colab/Kaggle; served by the API |
| Blockchain evidence contract (step 20) | `blockchain/` | Solidity, Hardhat | Polygon Amoy (testnet) |
| Android app (step 24) | `android/` | Capacitor + native call-control and UPI SDKs | Google Play |

## How one payment is checked

1. The user picks a receiver and an amount in the app.
2. The app sends the payment intent to the API with the user's Firebase sign-in token.
3. The API verifies the token, then gathers signals through connectors: the payee's bank-verified name
   (`payments`), number risk (`telecom`), registry reports (`fraud_registry`), and the user's own habits.
4. The Shield Score service (ML models) returns a score from 0 to 100, a level (Green, Amber or Red) and the
   reasons.
5. **Green:** the PIN step opens (NPCI Common Library in live mode). **Amber:** one plain-language question
   first. **Red:** Hunter Guardian takes over: the payment is held, the family is alerted, and the complaint
   is prepared.
6. The result and a fingerprint of the evidence are stored; fingerprints are anchored on Polygon in batches.

## Principles

- **Connectors, not vendors.** Feature code depends on `backend/app/providers/base.py` interfaces only.
  See [production-readiness.md](production-readiness.md).
- **The backend is the authority.** The browser never decides if a payment is safe; it shows what the API decides.
- **Secrets stay on the server.** The browser holds only Firebase's public web config. Gemini, bank and
  blockchain keys live in backend environment variables.
- **Locked by default.** Firestore and Storage rules deny everything until each collection gets a tested rule.
- **One error shape.** Every API error is `{"error": {"code", "message"}}` and carries an `X-Request-ID`.
- **Personal data is masked in logs**, and only hashes go on-chain.
- **Same checks everywhere.** Lint, type checks, tests and build run on every push (GitHub Actions).

## Environments

| Name | Web | API | Data |
|---|---|---|---|
| local | `npm run dev` (5173) | `uvicorn` (8000) | Firebase emulators or the dev project |
| staging | Firebase Hosting | Render (Singapore) | Practice data only |
| production | Firebase Hosting | India region | Real data, after the launch checklist |
