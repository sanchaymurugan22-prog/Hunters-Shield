# Hunter's Shield — V3 ML Integration

## Preserved Assets (`Hunters Shield ML System/`)
- `models/scam_exposure_v3.pkl` (Threshold: `0.9000000000000001`)
- `models/transaction_fraud_v3.pkl` (Threshold: `0.8200000000000002`)
- `models/model_features_v3.json` (24 ordered features)
- `reports/model_evaluation_v3.json`
- `reports/scenario_outcomes_v3.csv`

## Compatibility Requirements
The `.pkl` pipelines were serialized with:
- Python `3.14.10`
- `scikit-learn==1.8.0`
- `pandas==3.1.2`
- `numpy==2.5.5`
- `joblib==1.6.0`

`Final product/backend/requirements.txt` pins these exact versions to ensure clean `joblib.load()` deserialization.

## Dual Loading Strategy (Local vs. Render)
- **Local Development (`ML_ARTIFACT_SOURCE=auto`)**: `V3ModelService` reads directly from `ML_SYSTEM_PATH` (`../../Hunters Shield ML System`).
- **Render Deployment**: Run `python scripts/package_v3_artifacts.py` inside `Final product/backend/` to copy only the 5 required V3 runtime files into `app/ml/packaged_v3/` with SHA-256 verification (`manifest.json`). No datasets, legacy V1/V2 models, or training scripts are copied.

## Synthetic-Data Caveat
All V3 models and evaluation metrics are based on a synthetic 50,000-row dataset. They demonstrate prototype pipeline behaviour and must not be presented as proof of real-world fraud detection accuracy.
