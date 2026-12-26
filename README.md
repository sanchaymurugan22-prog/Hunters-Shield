# Hunter's Shield

**The payment app that checks every payment for scams before you enter your PIN.**

Hunter's Shield is a UPI payment app with built-in AI scam prevention. Before money leaves, it gives every
payment a Shield Score (Green, Amber or Red), learned from both known scam patterns and each person's own
habits. When a scam is likely, Hunter Guardian steps in: it holds the payment, talks to the user in their
language, alerts their family, and prepares the cybercrime complaint.

## Tech stack

| Part | Stack |
|---|---|
| Web app (laptop + phone, installable PWA) | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, i18next (8 languages) |
| Backend API | Python 3.12, FastAPI, Pydantic |
| Sign-in and data | Firebase Authentication, Cloud Firestore (Mumbai, asia-south1), Firebase Hosting |
| AI agent | Google Gemini on the backend, with masked data only. Hunter Guardian can use four read-only tools (scam list, your usual payments, score reasons, safety guide). Rules take over when AI is off |
| RAG | 21 safety passages written from RBI, NPCI, MHA, DoT, TRAI and SEBI pages; keyword (BM25) plus meaning (Gemini embeddings) search; every answer shows its source |
| AI guardrails | Three layers: what goes in, what comes out, and what the AI is allowed to do |
| ML | Three models: XGBoost payment score, a scam-message model for 8 languages, and an Isolation Forest that spots payments unlike yours. All run in the browser, with reasons ("Why this score?") |
| Voice and pictures | Hunter Voice in 8 languages (it can never send money); screenshots are read on the phone with Tesseract |
| Blockchain | Evidence fingerprints sealed by our own contract on the Polygon Amoy test network ([see it](https://amoy.polygonscan.com/address/0xA837EB4E1659831Ec8C33d1Ac94A6CD0e99d3a12)), with a public page where anyone can check a file |
| Android app | Capacitor, with a native CallGuard plugin (detect, end and screen scam calls) |
| Quality | Vitest, Testing Library, Oxlint, pytest, Ruff, mypy, GitHub Actions |

## Project layout

```
Hunter's Shield/
├── frontend/      Web app for laptop and phone browsers (React + TypeScript)
├── backend/       API server and official-partner connectors (Python + FastAPI)
├── firebase/      Firebase security rules, indexes and their tests (firebase/tests)
├── docs/          Architecture, build plan, setup, security review, go-live, Android, demo script
├── README.md      This file
├── package.json   Project-wide commands (npm run dev, npm run check, npm run deploy:web)
└── firebase.json  Firebase Hosting settings (+ .firebaserc: which Firebase project)
```

The Android app lives in `frontend/android/` and the evidence contract in `backend/contracts/`.
The Shield model is trained in the separate `ML System` folder; the trained model is copied to
`frontend/public/models/` and `backend/app/engine/`.

## How it works

```mermaid
flowchart LR
  P[Person pays<br/>and says what it is for] --> S{Shield Score<br/>rules + ML model}
  S -- under ₹5,000 --> N[Light check of the note] --> PIN[UPI PIN] --> OK[Paid, receipt picture]
  N -- sounds like a scam --> G
  S -- ₹5,000 or more, or Red --> G[Hunter Guardian<br/>AI + voice]
  G -- everyday reason --> PIN
  G -- scam --> X[Payment stopped<br/>call ended]
  X --> F[Family alerted]
  X --> C[Complaint drafted]
  X --> E[Evidence sealed<br/>with a fingerprint]
  R[Reports from users] --> L[(Shared Scam List)] --> S
```

**Who gets checked.** Every payment needs a few words (typed or spoken) about what it is for. From ₹5,000, to anyone,
even family, Hunter Guardian opens by itself, asks why and listens before the PIN. Small payments to one person that add up
to ₹5,000 in a day get the same check. A first payment to someone new is always confirmed.

**Paying during a call.** Scammers stay on the line while people pay, so the call has to be cut before the check starts. In the browser
the app can't see or cut calls: it asks ("Are you on a call?"), uses a hint (a call takes the microphone away from every other app) and
continues when the person comes back. The Android app sees phone, WhatsApp and video calls, and can cut a normal phone call with one tap.

**Scam label.** When people report a UPI ID or phone number, everyone who tries to pay it sees how many reported it. From five
different people it is marked as a scam. The label warns; the check before the PIN is what stops the payment.

**Locks.** An app PIN (or fingerprint) every time the app opens, and a separate UPI PIN for each linked bank account.

**What is practice.** Bank accounts, money and UPI PINs are for practice, and every receipt says so. Connected apps (Google Pay,
PhonePe and others) are a demo: only payments started in Hunter's Shield can be checked.

## Run it

```powershell
npm install        # once, in the project folder
npm run dev        # starts the backend (port 8000) and the web app (port 5173)
```

Open <http://localhost:5173>. Full setup: [docs/setup-guide.md](docs/setup-guide.md).

## Documents

- [Build plan](docs/build-plan.md)
- [Architecture](docs/architecture.md)
- [Production readiness: official approvals](docs/production-readiness.md)
- [Going live: the few things only the owner can switch on](docs/go-live.md)
- [Security review](docs/security-review.md)
- [Android app](docs/android.md)
- [Demo script](docs/demo-script.md)
- Designs: https://claude.ai/artifact/LU392oQLyd3gDMpW2cT1dY

## Status

All 25 build steps are done. Sign-in, data, the Shield Score with its ML model, AI agents, voice, family
alerts, the Shared Scam List, scam network map, evidence sealing and checking, the bank API and the Android app all work.
Official integrations that need government or bank approval (UPI, telecom, I4C, Bhashini) run through
sandbox connectors that follow each partner's real contract, and every account uses practice money.
No real money moves.
