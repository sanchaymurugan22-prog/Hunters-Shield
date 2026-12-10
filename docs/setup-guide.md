# Setup guide (Windows)

## Tools

Node.js LTS, Python 3.12, Git, VS Code and Java 21 (for the Firebase emulators). Install any that are missing:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Python.Python.3.12 -e
winget install --id Git.Git -e
winget install --id Microsoft.VisualStudioCode -e
winget install --id Microsoft.OpenJDK.21 -e
npm install -g firebase-tools
```

## First time in a fresh copy of the project

```powershell
npm install                                   # root tools (runs both servers together)
npm --prefix apps/web install                 # web app libraries
cd services\api
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -e ".[dev]"
Copy-Item .env.example .env                   # local backend settings (never committed)
cd ..\..
```

## Every day

| Task | Command (in the project folder) |
|---|---|
| Start backend + web app | `npm run dev`, then open <http://localhost:5173> |
| Run all checks (lint, types, tests) | `npm run check` |
| Save and upload to GitHub | VS Code → **Source Control** → write a message → **Commit** → **Sync Changes** |

## Settings

- **Web app:** Firebase project `hunters-shield` is built in (`apps/web/src/lib/firebase.config.ts`). To point at
  another project, set `VITE_FIREBASE_*` in `apps/web/.env.local`.
- **Backend:** `services/api/.env` (copy of `.env.example`). Secrets such as the Gemini key go only here and in
  the hosting provider's settings, never in Git.

## Problems

| Problem | Fix |
|---|---|
| `node` / `py` not found | Close and reopen the terminal after installing. |
| Port 5173 or 8000 in use | Stop the other running copy (Ctrl+C in its terminal). |
| System check says backend "Not reachable" | Check the `api` lines in the `npm run dev` output for errors. |
