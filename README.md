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
| Quality | Vitest, Testing Library, Oxlint, pytest, Ruff, mypy, GitHub Actions |

## Project layout

```
apps/web/         React + TypeScript web app
services/api/     FastAPI backend with connectors for every official partner
firebase/         Firestore and Storage security rules
docs/             Architecture, production readiness, build plan, setup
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
- Designs: https://claude.ai/artifact/LU392oQLyd3gDMpW2cT1dY

## Status

Every official integration (UPI, telecom, I4C, Bhashini) runs through a sandbox connector that follows the
real partner's contract. No real money moves.
