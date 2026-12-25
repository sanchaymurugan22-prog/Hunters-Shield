# Security review (step 22)

| Area | What protects it | Checked by |
|---|---|---|
| Accounts | Firebase Authentication; email must be confirmed before money or reports are allowed | `firebase/firestore.rules`, rules tests |
| Each person's data | Every Firestore collection is closed unless a rule opens it; people read and write only their own profile, account, payments and evidence | `firebase/tests/rules.test.ts` |
| Balance | Can only go down, only together with a new payment for exactly that amount, never below zero; opening balance is fixed | rules tests |
| Payment history | Cannot be edited after it is written | rules |
| Family | A guardian link needs the protected person's invite; only linked people can send alerts; guardians can only approve or stop | rules tests |
| Shared Scam List | One report per person per scammer, counted in the same write; who reported is never readable | rules tests |
| Evidence | Only SHA-256 fingerprints are stored, never files; only the owner can read them | rules tests |
| UPI PIN | One practice PIN per account, kept on the device only as a slow salted hash, never sent; people are told not to use their real one; five wrong tries make them wait; live UPI uses NPCI's own secure screen | `features/session/lock.test.tsx` |
| App lock | App PIN or fingerprint every time the app opens and after a minute in the background; kept on the device only, as a slow salted hash (PBKDF2, 150,000 rounds). Forgotten PIN: log in with the password | `features/session/lock.test.tsx` |
| Payment check | The PIN screen opens only for a payment that our check let through | `features/pay/pay.test.tsx` |
| Several accounts | One per bank, same balance rules as the first | rules tests |
| AI | Gemini key only on the server; phone numbers, UPI IDs, emails, account, Aadhaar and PAN numbers and OTPs are masked before any AI call; per-person rate limit; AI can never turn a scam verdict into "safe" | `backend/tests/test_agents.py` |
| AI guardrails | Prompt attacks, harmful requests, unknown links, requests for secrets and made-up figures are blocked; the agent has read-only tools. On our own test set: 20 of 20 attacks blocked, 0 of 20 normal questions blocked | `backend/tests/test_rag_and_guardrails.py` |
| Voice | Can open screens and fill in a payment, never send one; the scam check and UPI PIN still follow | `features/voice/intents.test.ts` |
| Screenshots | Read on the phone; the picture never leaves it | `lib/ocr.ts` |
| Scam network links | Create-only, for verified people, with no trace of who reported | rules tests |
| Bank API | API key compared in constant time; demo key works only until real keys are set | `backend/tests/test_bank_and_evidence.py` |
| Website | HTTPS only (HSTS), Content Security Policy limiting scripts, connections and frames to the services used (WebAssembly is allowed for the on-device screenshot reader), no framing, no MIME sniffing, strict referrer, camera and microphone only for this site | `firebase.json` |
| Dependencies | `npm audit`: 0 known vulnerabilities in the web app's runtime packages (22 Dec 2026) | `npm audit --omit=dev` |
| Secrets | None in Git: `.env` files are ignored; Render and Firebase hold secrets | `.gitignore` |

## Known limits

- Rate limits are kept in the backend's memory, so they reset when it restarts. A shared store is needed with more than one server.
- The device demo keeps its data in the browser, where anyone with the device can read it. It holds practice data only.
- The Shield model is trained on synthetic data; it must be retrained on real, consented data before real use.
