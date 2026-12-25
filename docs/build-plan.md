# Build plan

Status: ✅ done · 🔨 in progress · ⬜ next

The whole app is built screen by screen first (Part A), using sample data from the designs.
Then the real systems are connected behind those screens (Part B).

## Foundations

| # | Step | Status |
|---|---|---|
| 1 | Laptop setup (Node LTS, Python 3.12, Git, VS Code, Java 21, Firebase CLI) | ✅ |
| 2 | Project skeleton: web app, API with official-partner connectors, docs, CI | ✅ |
| 3 | Cloud setup: Firebase project `hunters-shield` (Mumbai), GitHub repo | ✅ |
| 4 | App base: design system in code, laptop and phone layouts, navigation, PWA, 8-language menus | ✅ |

## Part A: every screen

| # | Step | Screens | Status |
|---|---|---|---|
| 5 | Splash and getting started | Splash, Choose language, Welcome, Log in, Sign up, Verify code, About your payments, Link bank, Set app PIN | ✅ |
| 6 | Home and money | Home, Pay to, Scan QR, Receive money, Shop mode, History, Payment details | ✅ |
| 7 | Payment flow and Shield Score | QR Check warning, Enter amount, Green: enter PIN, Amber warning, Red: Hunter Guardian, Scam stopped, Payment done, Safety Report | ✅ |
| 8 | Protection | Scam Scanner, Scan result, Ask Hunter, Scam School, Report a scam | ✅ |
| 9 | Family and recovery | Family Guardian, Alert on family phone, Recovery Helper, Complaint draft, Evidence Locker, Notifications | ✅ |
| 10 | Profile and settings | Profile, Settings, Smart Limits, Privacy and permissions | ✅ |
| 11 | Consoles (laptop) | Bank Control Room, Demo Control Panel | ✅ |
| 12 | Finishing the UI | Sign-in, home, payments, warnings and Hunter Guardian in 8 languages (other screens still in English), animations, accessibility, every screen checked on phone and laptop | 🔨 |

## Part B: make it work for real

| # | Step | Status |
|---|---|---|
| 13 | Sign-in and data: Firebase Auth, Firestore model, tested security rules | ✅ |
| 14 | Backend: practice UPI, payments, balance and history | ✅ |
| 15 | Shield Score rules in the payment flow | ✅ |
| 16 | ML System: synthetic dataset (~8 lakh records, 35 scam types), models, evaluation, SHAP reasons | ✅ |
| 17 | AI agents: Guardian, Scam Scanner, Ask Hunter, Recovery (Gemini). Gemini key added here | ✅ |
| 18 | Voice in 8 languages: browser speech, then Bhashini | ✅ |
| 19 | Family alerts, Evidence Locker storage, Recovery, Shared Scam List. Firebase Blaze plan decision here | ✅ |
| 20 | Blockchain evidence contract on Polygon Amoy | ✅ |
| 21 | Bank Control Room API (Hunter Engine for banks) and Demo Panel wiring | ✅ |
| 22 | Testing, security review, speed, accessibility | ✅ |
| 23 | Go live: Firebase Hosting, Render, automatic deploys | ✅ |
| 24 | Android app (Capacitor): call hold and cut, UPI SDK slot | ✅ |
| 25 | Launch kit: README, architecture diagram, demo script, video plan | ✅ |
