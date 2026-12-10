# Hunter's Shield - one-time laptop setup (Windows PowerShell 5.1 or PowerShell 7).
# Start it by double-clicking setup\setup-laptop.cmd (it runs this file).
# Safe to run again: every step checks first and skips what is already done.

$ErrorActionPreference = 'Continue'
$Root = Split-Path -Parent $PSScriptRoot
$Results = New-Object System.Collections.Generic.List[string]

function Say($text) { Write-Host ""; Write-Host "==> $text" -ForegroundColor Cyan }
function Ok($text) { Write-Host "    OK  $text" -ForegroundColor Green; $Results.Add("OK    $text") }
function Warn($text) { Write-Host "    !!  $text" -ForegroundColor Yellow; $Results.Add("CHECK $text") }

function Refresh-Path {
  $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  $env:Path = "$machine;$user"
}

function Has($command) { return [bool](Get-Command $command -ErrorAction SilentlyContinue) }

function Install-Tool($name, $wingetId, $checkCommand) {
  if (Has $checkCommand) { Ok "$name is already installed"; return }
  Write-Host "    Installing $name ... (click Yes if Windows asks for permission)"
  winget install --id $wingetId -e --silent --accept-source-agreements --accept-package-agreements
  Refresh-Path
  if (Has $checkCommand) { Ok "$name installed" } else { Warn "${name} was installed, but close and reopen PowerShell, then run this script again" }
}

Clear-Host
Write-Host "Hunter's Shield - laptop setup" -ForegroundColor Magenta
Write-Host "Project folder: $Root"
Write-Host ""
Write-Host "This installs free developer tools with winget: Node.js LTS, Python 3.12, Git,"
Write-Host "VS Code, Java 21 and the Firebase CLI, then prepares the project."
Write-Host "By continuing you accept these tools' own licences (all free and open source"
Write-Host "or free to use). Windows may ask for permission a few times: click Yes."
Write-Host ""
$answer = Read-Host "Type Y and press Enter to start"
if ($answer -notmatch '^[Yy]') { Write-Host "Stopped. Nothing was changed."; exit 1 }

# ---------------------------------------------------------------- 1. Tools
Say "1/6  Installing tools"
if (-not (Has 'winget')) {
  Warn "winget is missing. Install 'App Installer' from the Microsoft Store, then run this again."
  Read-Host "Press Enter to close"; exit 1
}
Install-Tool 'Node.js LTS' 'OpenJS.NodeJS.LTS' 'node'
Install-Tool 'Git' 'Git.Git' 'git'
Install-Tool 'VS Code' 'Microsoft.VisualStudioCode' 'code'
Install-Tool 'Java 21' 'Microsoft.OpenJDK.21' 'java'

# Python: check for 3.12 specifically through the py launcher.
$hasPy312 = $false
if (Has 'py') {
  try {
    $null = & py -3.12 --version 2>$null
    if ($LASTEXITCODE -eq 0) { $hasPy312 = $true }
  } catch { $hasPy312 = $false }
}
if ($hasPy312) { Ok 'Python 3.12 is already installed' }
else {
  Write-Host "    Installing Python 3.12 ..."
  winget install --id Python.Python.3.12 -e --silent --accept-source-agreements --accept-package-agreements
  Refresh-Path
  if (Has 'py') { Ok 'Python 3.12 installed' } else { Warn 'Python 3.12: installed, but close and reopen PowerShell, then run this script again' }
}

if (Has 'npm') {
  if (Has 'firebase') { Ok 'Firebase CLI is already installed' }
  else {
    Write-Host "    Installing Firebase CLI ..."
    & npm install -g firebase-tools --no-fund --no-audit
    Refresh-Path
    if (Has 'firebase') { Ok 'Firebase CLI installed' } else { Warn 'Firebase CLI: reopen PowerShell and run this again' }
  }
}

# ---------------------------------------------------------------- 2. PowerShell + Git settings
Say "2/6  PowerShell and Git settings"
try {
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
  Ok 'PowerShell can run project scripts (CurrentUser: RemoteSigned)'
} catch { Warn "Could not change the execution policy: $($_.Exception.Message)" }

if (Has 'git') {
  if (-not (git config --global user.name)) { git config --global user.name 'Sanchay Murugan' }
  if (-not (git config --global user.email)) { git config --global user.email 'sanchay.murugan.official@gmail.com' }
  git config --global core.autocrlf false
  git config --global init.defaultBranch main
  Ok "Git user: $(git config --global user.name) <$(git config --global user.email)>"
}

# ---------------------------------------------------------------- 3. Project settings folders
Say "3/6  Putting GitHub and VS Code settings in place"
try {
  foreach ($pair in @(@('github', '.github'), @('vscode', '.vscode'))) {
    $src = Join-Path $PSScriptRoot $pair[0]
    $dst = Join-Path $Root $pair[1]
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    Copy-Item -Path (Join-Path $src '*') -Destination $dst -Recurse -Force -ErrorAction Stop
  }
  Ok '.github and .vscode are ready'
} catch { Warn "Settings folders: $($_.Exception.Message)" }

# ---------------------------------------------------------------- 4. Backend
Say "4/6  Backend (Python): virtual environment and libraries"
$api = Join-Path $Root 'services\api'
$venvPython = Join-Path $api '.venv\Scripts\python.exe'
Push-Location $api
try {
  if (-not (Test-Path $venvPython)) { & py -3.12 -m venv .venv }
  if (-not (Test-Path $venvPython)) { throw 'could not create the Python virtual environment' }
  & $venvPython -m pip install --upgrade pip --quiet
  & $venvPython -m pip install -e ".[dev]" --quiet
  if ($LASTEXITCODE -ne 0) { throw 'pip install failed' }
  if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
  Ok 'Backend libraries installed'
  & $venvPython -m pytest -q
  if ($LASTEXITCODE -eq 0) { Ok 'Backend tests pass' } else { Warn 'Backend tests failed (see above)' }
} catch { Warn "Backend setup: $($_.Exception.Message)" } finally { Pop-Location }

# ---------------------------------------------------------------- 5. Web app
Say "5/6  Web app (Node.js): libraries"
$web = Join-Path $Root 'apps\web'
Push-Location $web
try {
  & npm ci --no-fund --no-audit
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
  if (-not (Test-Path '.env.local')) { Copy-Item '.env.example' '.env.local' }
  Ok 'Web app libraries installed'
  & npm test
  if ($LASTEXITCODE -eq 0) { Ok 'Web app tests pass' } else { Warn 'Web app tests failed (see above)' }
} catch { Warn "Web app setup: $($_.Exception.Message)" } finally { Pop-Location }

# ---------------------------------------------------------------- 6. Git repository
Say "6/6  Local Git repository"
Push-Location $Root
try {
  if (-not (Test-Path '.git')) {
    git init -b main | Out-Null
    git add .
    git commit -q -m "Project skeleton: web app, API with official-partner connectors, docs and CI"
    Ok 'Git repository created with the first commit'
  } else { Ok 'Git repository already exists' }
} catch { Warn "Git: $($_.Exception.Message)" } finally { Pop-Location }

# ---------------------------------------------------------------- Summary
Write-Host ""
Write-Host "================ Summary ================" -ForegroundColor Magenta
$Results | ForEach-Object { Write-Host $_ }
Write-Host ""
Write-Host "Next: double-click setup\start-dev.cmd to start the backend and the web app."
Write-Host "A log of this run is saved in setup\setup-log.txt"
$Results | Set-Content -Path (Join-Path $PSScriptRoot 'setup-log.txt') -Encoding UTF8
Read-Host "Press Enter to close"
