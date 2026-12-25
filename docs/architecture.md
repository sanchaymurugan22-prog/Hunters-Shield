# Architecture

## Parts

| Part | Folder | Technology | Hosted on |
|---|---|---|---|
| Web app (laptop + phone browser, installable PWA) | `frontend/` | React 19, Vite, TypeScript, Tailwind CSS 4, React Router, TanStack Query, i18next | Firebase Hosting |
| Backend API | `backend/` | Python 3.12, FastAPI, Pydantic | Render (staging); India region before launch |
| Sign-in, database, files | `firebase/` | Firebase Authentication, Cloud Firestore (asia-south1), Cloud Storage | Firebase |
| ML system | `ML System` folder, next to `Final Product` | Python, NumPy, XGBoost, scikit-learn | Trained offline; the three exported models run in the browser |
| Blockchain evidence contract | `backend/contracts/` | Solidity, Hardhat | Polygon Amoy (testnet) |
| Android app | `frontend/android/` | Capacitor + native call-control and UPI SDKs | Google Play |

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

## The AI layer

| Piece | Where | What it does |
|---|---|---|
| Guardian agent | `backend/app/agents/agent.py` | Talks to the person about a held payment. It may call up to two rounds of read-only tools: `check_scam_list`, `compare_with_usual`, `explain_score`, `search_safety_guide`. |
| Safety search (RAG) | `backend/app/rag/` | Finds the right official passage by words (BM25) and, when Gemini is on, by meaning (embeddings). The two lists are joined with reciprocal rank fusion. If nothing fits, Hunter says so instead of guessing. |
| Guardrails | `backend/app/agents/guardrails.py` | **In:** masks personal data, blocks prompt attacks and harmful requests, and gives help lines when someone is in distress. **Out:** blocks unknown links and numbers, requests for a PIN or OTP, refund promises and made-up figures. **Actions:** only listed tools run, and the AI alone can never clear a score of 85 or more. |
| Payment score | `frontend/src/features/shield/` | XGBoost model plus rules, with an Isolation Forest as a second opinion on payments unlike yours. |
| Scam-message model | `frontend/src/features/shield/message.ts` | Logistic regression over letter groups; reads 8 languages and Indian languages typed in English letters. |
| Screenshot reading | `frontend/src/lib/ocr.ts` | Tesseract on the phone; the picture is never uploaded. |
| Hunter Voice | `frontend/src/features/voice/` | Understands a spoken request and opens the right screen. It fills in a payment but never sends it. |
| Scam network map | `frontend/src/features/console/network.ts` | Joins numbers, UPI IDs and links that the same scammers used, and finds the one that connects the most. |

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
