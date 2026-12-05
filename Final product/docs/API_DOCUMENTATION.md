# Hunter's Shield — API Documentation

Base URL (local): `http://localhost:8000/api/v1`

Protected endpoints require:
`Authorization: Bearer <Firebase_ID_Token>`

(In local non-production development with `DEV_ALLOW_MOCK_AUTH=true`, `Bearer DEV_LOCAL_DEMO_TOKEN` is accepted for testing without Firebase credentials.)

## Endpoints

### `GET /health`
Public health check verifying FastAPI and V3 ML model readiness.

### `GET /assessments/presets`
Returns 3 synthetic V3 test scenarios (`routine_known_contact`, `scam_exposure_kyc_call`, `high_risk_qr_mule_transfer`) with all 24 features.

### `POST /assessments/scam-exposure`
Runs both V3 models on the 24 validated features (`TransactionFeaturesInput`) and returns:
- `scam_exposure_probability`, `transaction_fraud_probability`
- `scam_exposure_threshold`, `transaction_fraud_threshold`
- `risk_decision`: `ALLOW` | `VERIFY` | `BLOCK_RECOMMENDATION`
- `risk_level`: `LOW` | `MEDIUM` | `HIGH`
- `evidence`, `explanation`, `recommended_next_action`, `follow_up_question`, `distinction_note`
- `prototype_only: true` and `synthetic_model_disclaimer`

### `POST /assessments/transaction-fraud`
Runs the identical 24-feature V3 assessment pipeline for pre-payment risk review.

### `POST /assistant/chat`
Rule-based V3 safety assistant supporting the 10 configured languages (`en`, `hi`, `ta`, `te`, `kn`, `ml`, `bn`, `mr`, `gu`, `pa`). Gemini integration is deferred (`gemini_status: "deferred_for_future_phase"`).

### `GET /analytics/overview`
Returns V3 synthetic dataset summary (50,000 simulated transactions), scenario breakdown across 12 scam categories, and held-out chronological test evaluation metrics.

### `GET /analytics/roadmap-modules`
Lists planned future security modules (`operational: false`).
