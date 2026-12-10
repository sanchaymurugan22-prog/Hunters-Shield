# Setup guide (Windows laptop)

## Quick way (recommended)

1. Open **Documents → Hunter's Shield → setup** in File Explorer.
2. Double-click **`setup-laptop.cmd`**, type `Y`, and click **Yes** whenever Windows asks for permission.
   It installs everything below and checks it. If it says to reopen PowerShell, just double-click it again.
3. Double-click **`start-dev.cmd`**. The browser opens <http://localhost:5173> with the System check page.

The rest of this page is the same setup done by hand, for reference or if something fails.

## Manual way

Follow this once. Every command runs in **PowerShell** (Start menu → type "PowerShell" → open
"Windows PowerShell" or "Terminal"). Copy one block at a time.

## 1. Install the tools

`winget` is Windows' built-in app installer. If a tool is already installed, winget says so and skips it.

```powershell
winget install --id OpenJS.NodeJS.LTS -e          # Node.js 26 LTS (web app)
winget install --id Python.Python.3.12 -e         # Python 3.12 (backend and ML)
winget install --id Git.Git -e                    # Git (version control)
winget install --id Microsoft.VisualStudioCode -e # VS Code (editor)
winget install --id Microsoft.OpenJDK.21 -e       # Java 21 (needed by the Firebase emulators)
winget install --id GitHub.cli -e                 # GitHub CLI (optional, makes pushing easier)
```

**Close PowerShell and open it again** so the new tools are found. Then check:

```powershell
node -v      # v26.x
npm -v
py -3.12 --version
git --version
java -version
```

Install the Firebase command-line tools and sign in with the Google account that owns your Firebase project:

```powershell
npm install -g firebase-tools
firebase login
```

Allow PowerShell to run the Python virtual-environment script (one time, only for your user):

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Tell Git who you are (use your GitHub name and email):

```powershell
git config --global user.name "Sanchay Murugan"
git config --global user.email "sanchay.murugan.official@gmail.com"
git config --global core.autocrlf false
```

## 2. Open the project

```powershell
cd "$HOME\Documents\Hunter's Shield"
Copy-Item -Recurse -Force setup\github .github   # GitHub checks (one time)
Copy-Item -Recurse -Force setup\vscode .vscode   # VS Code settings (one time)
code .
```

VS Code will offer to install the recommended extensions. Click **Install All**.

## 3. Start the backend

In VS Code: **Terminal → New Terminal**, then:

```powershell
cd services\api
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
Copy-Item .env.example .env
uvicorn app.main:app --reload --no-access-log
```

Leave it running. Check it in the browser: <http://localhost:8000/health> and the API explorer at
<http://localhost:8000/docs>.

## 4. Start the web app

Open a **second** terminal (the **+** button in the terminal panel):

```powershell
cd apps\web
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:5173>. The **System check** page should show:

- Backend (FastAPI): **Connected**, with the 8 connectors in `sandbox` mode
- Firebase: **Not set up yet** (that is step 3 of the build plan)

To try it on your phone: connect the phone to the same Wi-Fi, run `npm run dev -- --host`, and open the
"Network" address it prints. (Set `VITE_API_BASE_URL` in `.env.local` to your laptop's network address too.)

## 5. Run the checks (same as GitHub runs)

```powershell
# backend (in services\api, with .venv active)
ruff check . ; ruff format --check . ; mypy app ; pytest

# web app (in apps\web)
npm run lint ; npm run typecheck ; npm test ; npm run build
```

## 6. Put the project on GitHub (private)

1. Create an empty **private** repository on GitHub named `hunters-shield` (no README, no .gitignore).
2. In the project folder:

```powershell
cd "$HOME\Documents\Hunter's Shield"
git init -b main
git add .
git commit -m "Project skeleton: web app, API with official-partner connectors, docs and CI"
git remote add origin https://github.com/sanchaymurugan22-prog/hunters-shield.git
git push -u origin main
```

GitHub Actions will then run the checks on every push (the **Actions** tab).

## Things that must never be committed

`.env`, `.env.local`, service-account JSON files, and any private keys. The `.gitignore` already blocks
them. Keys go only in your local `.env` files and in Render/Firebase settings.

## If something goes wrong

| Problem | Fix |
|---|---|
| `node` / `py` not found | Close and reopen PowerShell after installing. |
| `Activate.ps1 cannot be loaded` | Run the `Set-ExecutionPolicy` line above. |
| Port 5173 or 8000 already in use | Close the other terminal that is running it. |
| System check says backend "Not reachable" | Make sure step 3's terminal is still running. |
