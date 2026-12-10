@echo off
rem Double-click to start Hunter's Shield on this laptop: backend, web app, then the browser.
set "ROOT=%~dp0.."
if not exist "%ROOT%\services\api\.venv\Scripts\python.exe" (
  echo The backend is not set up yet. Double-click setup\setup-laptop.cmd first.
  pause
  exit /b 1
)
start "Hunter's Shield - backend (port 8000)" /D "%ROOT%\services\api" cmd /k .venv\Scripts\python.exe -m uvicorn app.main:app --reload --no-access-log
start "Hunter's Shield - web app (port 5173)" /D "%ROOT%\apps\web" cmd /k npm run dev
echo Starting... the browser opens in a few seconds.
timeout /t 8 /nobreak >nul
start "" http://localhost:5173
