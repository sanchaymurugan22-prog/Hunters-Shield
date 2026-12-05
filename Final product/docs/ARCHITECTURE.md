# Hunter's Shield — System Architecture

## Overview

Hunter's Shield is a modular fintech security prototype focused on UPI scam exposure detection, transaction fraud prediction, and user safety education.

```text
React + Vite + TypeScript + Tailwind CSS (Firebase Hosting: hunters-shield)
        │  HTTPS + Firebase ID Token (+ optional App Check)
        ▼
Python + FastAPI + Pydantic (Render Web Service)
        ├── V3ModelService ──► scam_exposure_v3.pkl + transaction_fraud_v3.pkl
        ├── SafetyAssistantService ──► Rule-based V3 assistant (Gemini deferred)
        ├── AnalyticsService ──► V3 synthetic dataset & evaluation summaries
        └── FirestoreRepository ──► Cloud Firestore (hunters-shield)
```

## Key Architectural Boundaries

1. **Separated ML Core**: The existing `Hunters Shield ML System/` folder remains untouched outside `Final product/`. Local development reads from `ML_SYSTEM_PATH`, while Render deployment uses SHA-256 verified copies packaged under `backend/app/ml/packaged_v3/`.
2. **ML vs. AI Separation**: Deterministic probabilities and `ALLOW` / `VERIFY` / `BLOCK_RECOMMENDATION` decisions come strictly from the Scikit-learn V3 pipelines. The rule-based safety assistant (and future Gemini integration) explains model outputs without modifying or inventing scores.
3. **Security & Privacy**:
   - No UPI PINs, OTPs, CVVs, or banking passwords are requested or stored.
   - Protected FastAPI routes require Firebase ID token verification in production (`DEV_ALLOW_MOCK_AUTH=false`).
   - Simulated payment actions on the Home Dashboard are clearly labelled as prototype demos.
4. **Extensibility**: `backend/app/services/future_modules.py` and modular frontend pages allow adding Money Mule Network Detection, Transaction Graph Analysis, Complaint Drafting, and Gemini AI without rewriting existing flows.
