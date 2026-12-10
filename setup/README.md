# Laptop setup scripts

| File | What it does |
|---|---|
| `setup-laptop.cmd` | **Double-click once.** Installs the tools (Node.js LTS, Python 3.12, Git, VS Code, Java 21, Firebase CLI), puts the GitHub and VS Code settings in place, installs the project libraries, runs the tests, and makes the first Git commit. Safe to run again. |
| `start-dev.cmd` | **Double-click to work.** Starts the backend (port 8000) and the web app (port 5173) and opens the browser. Close the two windows to stop. |
| `github/`, `vscode/` | Copied into `.github` and `.vscode` by the setup script (remote tools cannot write there). |
