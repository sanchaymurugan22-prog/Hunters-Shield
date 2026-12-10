# Hunter's Shield

**The payment app that checks every payment for scams before you enter your PIN.**

Hunter's Shield is a UPI payment app with built-in AI scam prevention. Before money leaves, it gives every
payment a Shield Score (Green, Amber or Red), learned from both known scam patterns and each person's own
habits. When a scam is likely, Hunter Guardian steps in. It holds the payment, talks to the user in their
language, alerts their family, and prepares the cybercrime complaint.

## Project layout

```
apps/web/        React + Vite + TypeScript web app (laptop and phone browser, installable)
services/api/    FastAPI backend with connectors for every official partner
ml/              Dataset generator, model training, evaluation
contracts/       Solidity evidence contract (Polygon Amoy)
firebase/        Firestore and Storage security rules
designs/         Design canvas source files and link
docs/            Setup guide, architecture, production readiness, build plan
setup/           Files to move into .github and .vscode (see docs/setup-guide.md)
```

## Quick start

See **[docs/setup-guide.md](docs/setup-guide.md)**. In short:

```powershell
# backend
cd services\api ; py -3.12 -m venv .venv ; .venv\Scripts\Activate.ps1 ; pip install -e ".[dev]"
uvicorn app.main:app --reload --no-access-log

# web app (second terminal)
cd apps\web ; npm install ; npm run dev
```

## Documents

- [Build plan](docs/build-plan.md)
- [Architecture](docs/architecture.md)
- [Production readiness: official approvals](docs/production-readiness.md)
- [Designs](designs/README.md)

## Status

Practice mode: every official integration (UPI, telecom, I4C, Bhashini) runs through a sandbox connector
that follows the real partner's contract. No real money moves.
