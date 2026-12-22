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
| AI agents | Google Gemini on the backend, with masked data only; rule-based fallback for every agent |
| ML | XGBoost Shield model (ML System folder), run inside the browser and on the server, with reasons |
| Blockchain | Evidence fingerprints sealed on Polygon Amoy |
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
  P[Person pays] --> S{Shield Score<br/>rules + ML model}
  S -- Green --> PIN[UPI PIN] --> OK[Paid, receipt]
  S -- Amber --> W[One question] --> PIN
  S -- Red --> G[Hunter Guardian<br/>AI + voice]
  G -- everyday reason --> PIN
  G -- scam --> X[Payment stopped<br/>call ended]
  X --> F[Family alerted]
  X --> C[Complaint drafted]
  X --> E[Evidence sealed<br/>on Polygon]
  R[Reports from users] --> L[(Shared Scam List)] --> S
```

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
alerts, the Shared Scam List, evidence sealing, the bank API and the Android app all work.
Official integrations that need government or bank approval (UPI, telecom, I4C, Bhashini) run through
sandbox connectors that follow each partner's real contract, and every account uses practice money.
No real money moves.
