# Hunters Shield V3 — Dual-Model Prototype

Hunters Shield V3 is a local hackathon prototype for UPI scam-exposure and transaction-fraud risk assessment.

## What is included

- **Scam Exposure Model:** predicts whether a user may have been targeted by a scam, including attempts that did not result in a successful fraudulent transaction.
- **Transaction Fraud Model:** predicts the likelihood that the transaction is labelled as successful fraud in the synthetic dataset.
- **Combined Risk Engine:** combines both probabilities into `ALLOW`, `VERIFY`, or `BLOCK_RECOMMENDATION`.
- **Safety Assistant:** provides transparent, rule-based explanations and safety guidance from model outputs and reported signals.
- **Streamlit dashboard:** displays model evaluation and lets you inspect synthetic sample transactions.
- **CSV prediction CLI:** scores a CSV containing the 24 model features.

## Important limitations

1. All V3 labels and signals are synthetic. They are generated using explicit assumptions in `src/build_dual_target_dataset_v3.py`.
2. The reported test metrics are internal synthetic-data metrics, not evidence of real-world UPI fraud detection accuracy.
3. Scam attempts are sampled at 8.5%; successful execution is sampled at 58% conditional on an attempt. These are design assumptions, not measured rates.
4. The two targets share generated evidence. High performance can therefore reflect the generator's assumptions and does not prove generalisation to real scam behaviour.
5. The Safety Assistant is a local rule-based prototype, not a connected generative AI service.
6. `BLOCK_RECOMMENDATION` is only a recommendation. This software does not connect to, monitor, or block Google Pay, PhonePe, banks, UPI apps, SMS, calls, OTPs, or payment rails.
7. Never enter or store a real UPI PIN, OTP, password, or banking credential.

## Windows setup

Open PowerShell in the extracted project folder:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

## Build and validate V3 data

```powershell
python src/build_dual_target_dataset_v3.py
python src/validate_dual_target_dataset_v3.py
```

Outputs:
- `data/transactions_v3_dual_target.csv`
- `reports/dual_target_summary_v3.csv`
- `reports/scenario_outcomes_v3.csv`
- `reports/signal_attempt_comparison_v3.csv`
- `reports/signal_fraud_comparison_v3.csv`

## Train both models

```powershell
python src/train_dual_models_v3.py
```

Outputs:
- `models/scam_exposure_v3.pkl`
- `models/transaction_fraud_v3.pkl`
- `models/model_features_v3.json`
- `reports/model_evaluation_v3.json`

The data is split chronologically into 70% train, 15% validation and 15% test. Model selection and threshold selection use training/validation data. The final report is evaluated on the later test period.

## Run a sample prediction

```powershell
python src/predict_dual_models_v3.py --input data/sample_transactions_v3.csv --output data/sample_predictions_v3.csv
```

Input CSV must contain all 24 feature columns. Extra metadata columns are retained in output.

## Launch dashboard

```powershell
streamlit run app/dashboard.py
```

Streamlit will print a local URL (normally `http://localhost:8501`) to open in your browser.

## Project structure

```text
Hunters_Shield_V3_Complete/
├── app/
│   └── dashboard.py
├── data/
│   ├── customers_v2.csv
│   ├── transaction_history_v2.csv
│   ├── transactions_v3_dual_target.csv
│   ├── sample_transactions_v3.csv
│   └── sample_predictions_v3.csv
├── models/
│   ├── scam_exposure_v3.pkl
│   ├── transaction_fraud_v3.pkl
│   └── model_features_v3.json
├── reports/
│   ├── model_evaluation_v3.json
│   ├── scenario_outcomes_v3.csv
│   └── ...
├── src/
│   ├── build_dual_target_dataset_v3.py
│   ├── validate_dual_target_dataset_v3.py
│   ├── train_dual_models_v3.py
│   ├── risk_engine_v3.py
│   ├── safety_assistant_v3.py
│   └── predict_dual_models_v3.py
└── requirements.txt
```

## Model metrics from this generated synthetic run

See `reports/model_evaluation_v3.json` for full metrics and confusion matrices. Current test-set metrics are recorded there. They must not be presented as real-world performance.

## Next work before any real deployment

- Validate the data-generation assumptions with domain experts and real, lawfully obtained, consented and appropriately de-identified data.
- Add an independently sourced dataset and an untouched external test set.
- Evaluate calibration, false-positive burden, subgroup performance and category-level performance with sufficient samples.
- Add security, privacy, audit logging, model monitoring and human review.
- Integrate with a payment provider only through authorised APIs and formal partnerships.
