@echo off
rem Double-click to save your work and send it to GitHub (sanchaymurugan22-prog/hunters-shield).
rem The first run replaces the old prototype's files; its history stays in the repo.
setlocal
cd /d "%~dp0.."
where git >nul 2>&1
if errorlevel 1 (
  echo Git is not installed. Double-click setup\setup-laptop.cmd first.
  pause
  exit /b 1
)

echo.
echo [1/4] Saving your latest changes...
git add -A
git commit -q -m "Connect the hunters-shield Firebase project and add GitHub publish script"
if errorlevel 1 echo       Nothing new to save.

echo [2/4] Connecting to GitHub...
git remote get-url origin >nul 2>&1
if errorlevel 1 git remote add origin https://github.com/sanchaymurugan22-prog/hunters-shield.git

echo [3/4] Fetching the current GitHub version...
git fetch origin main
if errorlevel 1 (
  echo Could not reach GitHub. Check the internet connection and sign-in, then try again.
  pause
  exit /b 1
)
git merge-base --is-ancestor origin/main HEAD >nul 2>&1
if errorlevel 1 (
  echo       Replacing the old prototype files with the new codebase...
  git merge -s ours --allow-unrelated-histories -m "Replace the old prototype with the new Hunter's Shield codebase" origin/main
  if errorlevel 1 (
    echo Merge failed. Nothing was sent to GitHub.
    pause
    exit /b 1
  )
)

echo [4/4] Sending to GitHub... (sign in if a GitHub window opens)
git push -u origin main
if errorlevel 1 (
  echo Push failed. Nothing changed on GitHub.
  pause
  exit /b 1
)
echo.
echo Done: https://github.com/sanchaymurugan22-prog/hunters-shield
git log --oneline -3 > "%~dp0publish-log.txt"
git status --short >> "%~dp0publish-log.txt"
pause
