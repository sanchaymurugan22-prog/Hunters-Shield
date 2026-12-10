# Backend: Hunter's Shield API

The server behind the app: payments, the Shield Score, AI agents and safety services. The browser never
decides whether a payment is safe; this server does.

**Stack:** Python 3.12, FastAPI, Pydantic. Tests with pytest, checks with Ruff and mypy.

```
app/
├── main.py         Starts the API (security headers, request IDs, error format)
├── api/            HTTP endpoints (e.g. /health)
├── core/           Settings, errors, logging with personal data masked
└── providers/      Connectors to official partners: UPI, telecom, I4C, Bhashini, AI, blockchain
    ├── base.py     What each connector must do
    └── sandbox/    Practice versions used until the official approvals arrive
tests/              Automated tests
Dockerfile          Production container
render.yaml         Staging deployment on Render
```

| Command (in this folder) | What it does |
|---|---|
| `.venv\Scripts\python.exe -m uvicorn app.main:app --reload` | Start on http://localhost:8000 (docs at /docs) |
| `.venv\Scripts\python.exe -m pytest` | Run the tests |
| `.venv\Scripts\ruff.exe check .` / `.venv\Scripts\mypy.exe app` | Check code style and types |

Settings: `.env` (copy of `.env.example`). Secrets such as the Gemini key go only there and in the
hosting settings, never in Git. See `docs/production-readiness.md` for each connector's official approval.
