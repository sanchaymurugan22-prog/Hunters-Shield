# Hunters Shield — Version 2 ML Completion Report

## What was built
- Unified account registry: 15,644 account IDs.
- Unified transaction ledger: 50,000 transaction rows.
- Leakage-aware feature dataset: 50,000 rows and 24 model features.
- Prior-only customer and recipient activity features (no future transactions used).
- Simulated scam-contact evidence generated before successful-fraud labels.
- Chronological train/validation/test split: 70% / 15% / 15%.
- Compared Logistic Regression, Random Forest, and HistGradientBoosting.
- Selected model: **random_forest** using validation F1.
- Saved a prediction script and tested it on 10 sample records.

## Held-out test results
| Metric | Result |
|---|---:|
| Accuracy | 0.945 |
| Precision | 0.456 |
| Recall | 0.684 |
| F1 | 0.547 |
| ROC-AUC | 0.930 |
| PR-AUC | 0.473 |
| Decision threshold | 0.58 |

Confusion matrix (actual rows: genuine, fraud; predicted columns: genuine, fraud):
`[[6839, 297], [115, 249]]`

## Important limitations
- All data and results are synthetic. These metrics do not establish real-world detection performance.
- The account registry links the existing customer sender IDs and external recipient IDs. It does not turn the separate legacy `transaction_edges_v2.csv` chains into verified links. Those legacy chain files were not used for model training.
- The graph-derived signals are point-in-time, one-hop recipient history features (prior incoming transaction count, prior unique senders and prior inflow). This is not yet a validated multi-hop money-mule detector.
- The fraud label represents a simulated successful scam outcome. Signals represent simulated pre-transaction context and are not real user reports.
- Thresholds are prototype triage settings. `BLOCK_RECOMMENDATION` is only a recommendation in the demo; this code cannot block or control a real UPI payment.

## Run on Windows
Open PowerShell in the project root and activate your existing environment:
```powershell
.\.venv\Scripts\Activate.ps1
```
Install requirements if needed:
```powershell
python -m pip install -r requirements.txt
```
Rebuild the V2 dataset and model:
```powershell
python src/build_ml_pipeline_v2.py
```
Score a CSV that contains all columns in `models/model_features_v2_ml.txt`:
```powershell
python src/predict_transaction_v2.py --input data/sample_transactions_for_prediction_v2.csv --output reports/sample_predictions_v2_ml.csv
```

## New files
- `src/build_ml_pipeline_v2.py`
- `src/predict_transaction_v2.py`
- `data/account_registry_v2_ml.csv`
- `data/transaction_ledger_v2_ml.csv`
- `data/transactions_v2_ml_ready.csv`
- `data/split_train_v2_ml.csv`, `data/split_validation_v2_ml.csv`, `data/split_test_v2_ml.csv`
- `data/sample_transactions_for_prediction_v2.csv`
- `models/fraud_detection_model_v2_ml.pkl`
- `models/model_features_v2_ml.txt`
- `reports/model_evaluation_v2_ml.json`
- `reports/model_comparison_v2_ml.csv`
- `reports/feature_importance_v2_ml.csv`
- `reports/sample_predictions_v2_ml.csv`
