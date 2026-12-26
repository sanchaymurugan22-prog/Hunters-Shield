# Going live: what only the owner can switch on

The code is complete and deployed. A few switches belong to accounts only the owner can open, so
they are listed here, each with why it matters. Until each one is done, the app keeps working: it
falls back safely and says so.

## 1. Turn on sign-in methods in Firebase (2 minutes, needed for real accounts)

Why: Firebase only accepts the sign-in methods you switch on. Without this, "Create account" shows
"This way of signing in isn't switched on yet" (the demo still works).

1. Open <https://console.firebase.google.com/project/hunters-shield/authentication/providers>,
   signed in as the project owner.
2. Click **Get started** if asked. Choose **Email/Password**, switch on the first toggle, **Save**.
3. Optional: choose **Google**, switch it on, pick your support email, **Save**.
4. Settings tab → **Authorized domains**: check that `hunters-shield.web.app` is listed.

## 2. Start the backend on Render (5 minutes, needed for the AI agents and blockchain)

Why: the AI agents, evidence sealing and the bank API run on the backend. Without it the app uses
its built-in rules, so people stay protected, just without AI-written answers.

1. Open <https://dashboard.render.com>, **New** → **Blueprint**.
2. Connect GitHub and pick **sanchaymurugan22-prog/Hunters-Shield**.
3. Blueprint file path: `backend/render.yaml`. Click **Apply**.
4. Render asks for three secret values:
   - `HS_GEMINI_API_KEY` (or `GEMINI_API_KEY`): your Gemini API key from <https://aistudio.google.com/apikey>.
     Type it only into Render, never into chat, email or the code.
   - `HS_BANK_API_KEYS`: leave empty for now (the demo key `hs_test_demo` works until you add one).
   - `HS_POLYGON_PRIVATE_KEY`: leave empty. Step 3 sets the wallet key in its own group.
5. Wait for "Live". The address should be `https://hunters-shield-api.onrender.com`.
   If Render gives a different address, tell Claude so the app is pointed at it.

The free plan sleeps after 15 minutes without use; the app wakes it when it opens, and the first
answer after a sleep can take up to a minute (the rules answer meanwhile).

## 3. Optional: seal evidence on the real Polygon test network

Why: without it, evidence fingerprints are sealed on a practice ledger inside the backend. With it,
anyone can check them on <https://amoy.polygonscan.com>.

1. Make a **new** wallet key only for this. Never use a wallet that holds real money.
2. In Render, make an Environment Group with one variable, `POLYGON_WALLET_KEY`, set to that key, and
   link the group to `hunters-shield-api`. Type the key there only, never in a file or a chat.
3. Open <https://hunters-shield-api.onrender.com/v1/evidence/ledger>. It shows the wallet's public address.
4. Send free test POL to that address from an Amoy faucet
   (<https://docs.polygon.technology/tools/gas/matic-faucet>).
5. The same page then says `"ready": true`. The first seal puts `contracts/EvidenceRegistry.sol` on the
   chain by itself. If Polygon is busy or the wallet is empty, the app uses the practice ledger and says so.

## 4. Optional: Android app

See [android.md](android.md). It needs Android Studio on the laptop.

## What stays in sandbox until official approval

UPI payments (NPCI via a sponsor bank), telecom fraud signals (DoT), the I4C suspect registry,
filing complaints directly into NCRP, and Bhashini voices. Each runs through a connector that follows
the real partner's contract; see [production-readiness.md](production-readiness.md).
