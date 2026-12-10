# Production readiness: what needs official approval

Hunter's Shield is built as a real product. Everything we can build ourselves is built for real.
Where a feature needs an official licence, partnership or government access, the app talks to a
**connector** (`backend/app/providers/base.py`). Today each connector runs a **sandbox**
(practice) version that behaves like the real partner. When the approval arrives, we add the live
client and switch one setting (`HS_<NAME>_MODE=live`). No feature code changes.

## Connectors

| Connector | Live partner | What is needed | Who grants it | Today |
|---|---|---|---|---|
| `payments` | NPCI UPI, through a sponsor PSP bank | Become a Third-Party Application Provider (TPAP): partner with a PSP bank, NPCI approval and audit, UPI Common Library (PIN entry) and device binding | NPCI + sponsor bank | Sandbox: practice UPI IDs, practice money, real UPI rules (₹2 lakh limit, idempotency) |
| `telecom` | DoT Digital Intelligence Platform | Financial Fraud Risk Indicator (FRI) and Mobile Number Revocation List (MNRL), shared with banks and UPI providers; SIM-swap signals from operators | DoT, through the partner bank | Sandbox: practice risky numbers |
| `fraud_registry` | I4C Suspect Registry, bank and NPCI fraud intelligence | Authorised access as a regulated entity or via the partner bank | MHA (I4C), partner bank | Sandbox: practice registry, our own Shared Scam List |
| `cybercrime` | NCRP (cybercrime.gov.in) and CFCFRMS (1930) | No public filing API: integration through the bank's CFCFRMS connection or an I4C partnership | I4C | Sandbox: prepares the full complaint; the user files it in one tap |
| `language` | Bhashini (MeitY) | Bhashini/ULCA account and API key | MeitY Bhashini | Sandbox: app's own translations and the browser's speech |
| `notifications` | Firebase Cloud Messaging | Set up in our Firebase project | Us | Sandbox until step 14 |
| `ledger` | Polygon (Amoy testnet, then mainnet) | Deployed contract and a small funded wallet | Us | Sandbox until step 15 |
| `ai` | Google Gemini | API key (free tier for development, paid tier before real users) | Us | Sandbox until step 12 |

## Rules that shape the design now

**The PIN is never ours.** In live UPI, the PIN is typed into NPCI's Common Library on the phone and sent
encrypted to the bank. Hunter's Shield checks the payment **before** that screen opens. Our PIN screens in the
designs are the stand-in for the Common Library.

**Real UPI payments happen in the Android app.** UPI device binding (an SMS from the registered SIM) and the
Common Library are mobile SDKs, so live payments run in the Android app (step 20). The web app keeps every
safety feature (Scam Scanner, reports, family, recovery, Bank Control Room) and the full flow in sandbox mode.

**Call hold and cut need Android.** Holding or ending a call needs the default phone app role (or call
screening) on Android, and Google Play's policy for call and SMS permissions. The web app shows these
moments with the Demo Control Panel.

**Payment data stays in India.** RBI's storage-of-payment-data directive (2018) requires payment system data to
be stored only in India.

- Firestore: create the database in **asia-south1 (Mumbai)**. The location cannot be changed later.
- Backend: Render has no India region (Singapore is the closest), so Render is our **staging** host with practice
  data only. Before real users, the API moves to an India region (Cloud Run asia-south1 or an Indian cloud).
  The Dockerfile already supports this.

**Personal data protection (DPDP Act 2023 and DPDP Rules 2025).** The Rules were notified on 13–14 November
2025 and apply in phases up to May 2027. We build to the full standard now:

- clear consent screens and a privacy notice in the user's language
- collect only what a feature needs
- the user can see, download and delete their data (Permissions and privacy screen)
- a way to raise grievances, and breach handling
- personal data is masked in logs (`backend/app/core/logging.py`); only fingerprints (hashes) go on-chain

**Security incident reporting.** CERT-In's 2022 directions require reporting cyber incidents within 6 hours
and keeping logs for 180 days in India. Our structured logs and request IDs are the start of this.

**AI and personal data.** Gemini's free tier may use prompts to improve Google's products, so only practice
or masked data is sent during development. Before real users, the AI connector moves to a paid plan, with
data controls and an India region if available.

## Launch checklist (before real customers)

- [ ] Company registered; sponsor PSP bank agreement; NPCI TPAP approval and audit
- [ ] Android app with UPI Common Library and device binding
- [ ] API hosted in India; Firestore and Storage in India
- [ ] DoT FRI/MNRL and I4C access through the bank partner
- [ ] DPDP: privacy notice, consent records, data-deletion flow, grievance officer, breach process
- [ ] CERT-In contact point, 6-hour incident process, 180-day log retention
- [ ] External security audit (VAPT) and fixes
- [ ] Gemini on a paid plan with data controls; Bhashini production key
- [ ] Google Play policy declarations for call and SMS permissions
