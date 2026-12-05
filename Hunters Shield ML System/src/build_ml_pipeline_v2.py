"""
Hunters Shield V2 - leakage-aware synthetic ML pipeline.

Builds a unified account registry and transaction ledger from the existing
50,000-row customer history, creates point-in-time behavioural/graph features,
simulates scam-contact evidence before deriving outcomes, performs a
chronological train/validation/test split, compares three classifiers, and
saves the selected model and reports.

All outputs are NEW *_v2_ml* files. Existing V1/V2 source files are untouched.
Synthetic metrics are not evidence of real-world fraud detection performance.
"""
from pathlib import Path
import json
import warnings

import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score, confusion_matrix,
    classification_report
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

SEED = 20261205
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MODELS = ROOT / "models"
REPORTS = ROOT / "reports"
for folder in (DATA, MODELS, REPORTS):
    folder.mkdir(parents=True, exist_ok=True)

SCENARIOS = [
    "fake_customer_care", "collect_request_scam", "qr_code_scam",
    "kyc_update_scam", "electricity_bill_scam", "job_scam",
    "investment_scam", "task_scam", "impersonation_scam",
    "parcel_customs_scam", "remote_access_scam", "account_takeover"
]

FEATURES = [
    "amount_inr", "transaction_hour", "transaction_day_of_week",
    "amount_ratio", "device_changed", "location_changed", "unusual_hour",
    "recipient_known", "previous_transaction_count",
    "minutes_since_previous", "customer_history_count",
    "customer_prior_avg_amount", "customer_prior_max_amount",
    "recipient_prior_tx_count", "recipient_prior_unique_senders",
    "recipient_prior_total_inflow", "recipient_prior_unique_sender_ratio",
    "user_reported_urgency", "call_or_message_reported",
    "identity_verified_independently", "remote_access_requested",
    "pin_or_otp_requested", "qr_claims_receive_money",
    "independent_contact_verification"
]

def require_columns(df, required, name):
    missing = sorted(set(required) - set(df.columns))
    if missing:
        raise ValueError(f"{name} is missing required columns: {missing}")

def load_inputs():
    customers = pd.read_csv(DATA / "customers_v2.csv")
    tx = pd.read_csv(DATA / "transaction_history_v2.csv")
    require_columns(customers, ["customer_id", "home_city", "usual_device",
        "typical_transaction_amount", "usual_transaction_hour"], "customers_v2.csv")
    require_columns(tx, ["transaction_id", "customer_id", "recipient_id",
        "timestamp", "amount_inr", "device_id", "location_city",
        "recipient_known", "previous_transaction_count",
        "minutes_since_previous"], "transaction_history_v2.csv")
    tx["timestamp"] = pd.to_datetime(tx["timestamp"], errors="coerce")
    if tx["timestamp"].isna().any():
        raise ValueError("Invalid timestamps found in transaction history.")
    if tx["transaction_id"].duplicated().any():
        raise ValueError("Duplicate transaction IDs found.")
    if tx[["customer_id", "recipient_id"]].isna().any().any():
        raise ValueError("Missing sender/customer or recipient IDs.")
    if (tx["amount_inr"] <= 0).any():
        raise ValueError("Non-positive transaction amounts found.")
    tx = tx.sort_values(["timestamp", "transaction_id"]).reset_index(drop=True)
    return customers, tx

def build_registry(customers, tx):
    sender_ids = customers["customer_id"].astype(str).unique()
    recipient_ids = tx["recipient_id"].astype(str).unique()
    all_ids = sorted(set(sender_ids) | set(recipient_ids))
    registry = pd.DataFrame({"account_id": all_ids})
    registry["account_type"] = np.where(
        registry["account_id"].isin(set(sender_ids)), "customer_account", "external_recipient"
    )
    registry["customer_id"] = registry["account_id"].where(
        registry["account_type"].eq("customer_account"), ""
    )
    if registry["account_id"].duplicated().any():
        raise ValueError("Account registry contains duplicate IDs.")
    return registry

def add_prior_features(customers, tx, rng):
    """Every rolling feature uses only transactions strictly before current row."""
    lookup = customers.set_index("customer_id")
    df = tx.copy()
    for col in ["usual_device", "home_city", "typical_transaction_amount",
                "usual_transaction_hour"]:
        df[col] = df["customer_id"].map(lookup[col])
    df["transaction_hour"] = df["timestamp"].dt.hour
    df["transaction_day_of_week"] = df["timestamp"].dt.dayofweek
    df["device_changed"] = (df["device_id"] != df["usual_device"]).astype(int)
    df["location_changed"] = (df["location_city"] != df["home_city"]).astype(int)
    df["amount_ratio"] = (
        df["amount_inr"] / df["typical_transaction_amount"].clip(lower=1)
    ).clip(upper=100)
    hour_diff = (df["transaction_hour"] - df["usual_transaction_hour"]).abs()
    hour_diff = np.minimum(hour_diff, 24 - hour_diff)
    df["unusual_hour"] = (hour_diff > 5).astype(int)

    # Point-in-time customer and recipient histories.
    customer_count, customer_sum, customer_max = {}, {}, {}
    recipient_count, recipient_senders, recipient_sum = {}, {}, {}
    out = []
    for row in df.itertuples(index=False):
        cid, rid = str(row.customer_id), str(row.recipient_id)
        c_count = customer_count.get(cid, 0)
        c_sum = customer_sum.get(cid, 0.0)
        c_max = customer_max.get(cid, 0.0)
        r_count = recipient_count.get(rid, 0)
        r_senders = recipient_senders.get(rid, set())
        r_sum = recipient_sum.get(rid, 0.0)
        out.append((
            c_count,
            c_sum / c_count if c_count else float(row.typical_transaction_amount),
            c_max if c_count else float(row.typical_transaction_amount),
            r_count, len(r_senders), r_sum,
            (len(r_senders) / r_count) if r_count else 0.0
        ))
        customer_count[cid] = c_count + 1
        customer_sum[cid] = c_sum + float(row.amount_inr)
        customer_max[cid] = max(c_max, float(row.amount_inr))
        recipient_count[rid] = r_count + 1
        if rid not in recipient_senders:
            recipient_senders[rid] = set()
        recipient_senders[rid].add(cid)
        recipient_sum[rid] = r_sum + float(row.amount_inr)

    hist = pd.DataFrame(out, columns=[
        "customer_history_count", "customer_prior_avg_amount",
        "customer_prior_max_amount", "recipient_prior_tx_count",
        "recipient_prior_unique_senders", "recipient_prior_total_inflow",
        "recipient_prior_unique_sender_ratio"
    ])
    df = pd.concat([df.reset_index(drop=True), hist], axis=1)
    return df

def simulate_pre_transaction_evidence(df, rng):
    """
    Simulate contact/attack evidence independently of the final fraud label.
    A scam attempt is sampled first; its scenario-specific evidence is generated;
    successful execution is sampled last to produce the target.
    """
    n = len(df)
    attempt = rng.random(n) < 0.085
    scenario = np.full(n, "genuine", dtype=object)
    scenario[attempt] = rng.choice(SCENARIOS, size=int(attempt.sum()))
    scenario_series = pd.Series(scenario)

    # Signals reflect reported pre-transaction context, not a copied fraud label.
    def signal(base, attempted, scenario_names=None, boost=0.0):
        p = np.full(n, base, dtype=float)
        p[attempt] = attempted
        if scenario_names:
            mask = np.isin(scenario, scenario_names)
            p[mask] = np.minimum(0.95, p[mask] + boost)
        return (rng.random(n) < p).astype(int)

    urgency = signal(0.035, 0.30)
    contact = signal(0.025, 0.42)
    remote = signal(0.008, 0.20, ["remote_access_scam", "fake_customer_care"], 0.25)
    pin_otp = signal(0.012, 0.18, ["kyc_update_scam", "impersonation_scam"], 0.20)
    qr_receive = signal(0.010, 0.22, ["qr_code_scam", "collect_request_scam"], 0.25)
    independent = signal(0.72, 0.34)
    verified = signal(0.78, 0.38)

    # Some scam attempts fail or are stopped. Labels describe executed fraud,
    # not mere contact; genuine transactions can still carry suspicious signals.
    success_prob = np.where(attempt, 0.58, 0.0)
    successful = (rng.random(n) < success_prob).astype(int)

    df["user_reported_urgency"] = urgency
    df["call_or_message_reported"] = contact
    df["remote_access_requested"] = remote
    df["pin_or_otp_requested"] = pin_otp
    df["qr_claims_receive_money"] = qr_receive
    df["identity_verified_independently"] = independent
    df["independent_contact_verification"] = verified
    df["is_fraud"] = successful
    df["fraud_scenario"] = np.where(successful == 1, scenario, "genuine")
    df["scenario_id"] = pd.Series(df["fraud_scenario"]).map(
        {name: i for i, name in enumerate(SCENARIOS, start=1)}
    ).fillna(0).astype(int)
    return df

def create_ledger(df):
    ledger = df[[
        "transaction_id", "customer_id", "recipient_id", "timestamp",
        "amount_inr", "device_id", "location_city", "is_fraud",
        "fraud_scenario"
    ]].copy()
    ledger = ledger.rename(columns={
        "customer_id": "sender_account_id",
        "recipient_id": "recipient_account_id"
    })
    return ledger

def chronological_split(df):
    df = df.sort_values(["timestamp", "transaction_id"]).reset_index(drop=True)
    n = len(df)
    train_end = int(n * 0.70)
    val_end = int(n * 0.85)
    return df.iloc[:train_end].copy(), df.iloc[train_end:val_end].copy(), df.iloc[val_end:].copy()

def build_models():
    return {
        "logistic_regression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("model", LogisticRegression(max_iter=1500, class_weight="balanced", random_state=SEED))
        ]),
        "random_forest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("model", RandomForestClassifier(
                n_estimators=350, max_depth=12, min_samples_leaf=8,
                class_weight="balanced_subsample", random_state=SEED,
                n_jobs=-1
            ))
        ]),
        "hist_gradient_boosting": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("model", HistGradientBoostingClassifier(
                max_iter=180, learning_rate=0.08, max_leaf_nodes=20,
                l2_regularization=2.0, random_state=SEED
            ))
        ])
    }

def safe_auc(y, p):
    return float(roc_auc_score(y, p)) if pd.Series(y).nunique() == 2 else None

def evaluate(name, model, X, y, threshold=0.5):
    prob = model.predict_proba(X)[:, 1]
    pred = (prob >= threshold).astype(int)
    return {
        "model": name, "threshold": float(threshold),
        "accuracy": float(accuracy_score(y, pred)),
        "precision": float(precision_score(y, pred, zero_division=0)),
        "recall": float(recall_score(y, pred, zero_division=0)),
        "f1": float(f1_score(y, pred, zero_division=0)),
        "roc_auc": safe_auc(y, prob),
        "pr_auc": float(average_precision_score(y, prob)),
        "confusion_matrix": confusion_matrix(y, pred).tolist(),
        "classification_report": classification_report(
            y, pred, target_names=["Genuine", "Fraud"], output_dict=True,
            zero_division=0
        )
    }

def main():
    print("HUNTERS SHIELD V2 - LEAKAGE-AWARE ML PIPELINE")
    rng = np.random.default_rng(SEED)
    customers, tx = load_inputs()
    print(f"Loaded {len(customers):,} customers and {len(tx):,} transactions.")

    registry = build_registry(customers, tx)
    enriched = add_prior_features(customers, tx, rng)
    enriched = simulate_pre_transaction_evidence(enriched, rng)

    ledger = create_ledger(enriched)
    sender_ids = set(registry["account_id"])
    recipient_ids = set(ledger["recipient_account_id"])
    if not set(ledger["sender_account_id"]).issubset(sender_ids):
        raise ValueError("Ledger has sender accounts missing from registry.")
    if not recipient_ids.issubset(sender_ids | set(registry["account_id"])):
        raise ValueError("Ledger has recipient accounts missing from registry.")

    registry.to_csv(DATA / "account_registry_v2_ml.csv", index=False)
    ledger.to_csv(DATA / "transaction_ledger_v2_ml.csv", index=False)
    enriched.to_csv(DATA / "transactions_v2_ml_ready.csv", index=False)

    # Explicitly exclude identifiers, timestamps, scenario labels and target.
    X = enriched[FEATURES].replace([np.inf, -np.inf], np.nan)
    y = enriched["is_fraud"].astype(int)
    if X.isna().all().any():
        raise ValueError("At least one feature is entirely missing.")
    train, val, test = chronological_split(enriched)
    X_train, y_train = train[FEATURES], train["is_fraud"].astype(int)
    X_val, y_val = val[FEATURES], val["is_fraud"].astype(int)
    X_test, y_test = test[FEATURES], test["is_fraud"].astype(int)
    if y_train.nunique() < 2 or y_val.nunique() < 2 or y_test.nunique() < 2:
        raise ValueError("A chronological split contains only one class. Review data generation.")

    pd.DataFrame({"feature": FEATURES}).to_csv(MODELS / "model_features_v2_ml.txt", index=False, header=False)
    for split_name, part in [("train", train), ("validation", val), ("test", test)]:
        part[["transaction_id", "timestamp", "is_fraud", "fraud_scenario"]].to_csv(
            DATA / f"split_{split_name}_v2_ml.csv", index=False
        )

    results = []
    fitted = {}
    for name, model in build_models().items():
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        fitted[name] = model
        results.append(evaluate(name, model, X_val, y_val))

    # Select using validation F1; test data remains untouched until final evaluation.
    results_df = pd.DataFrame([{
        k: r[k] for k in ["model", "accuracy", "precision", "recall", "f1", "roc_auc", "pr_auc"]
    } for r in results]).sort_values(["f1", "recall", "precision"], ascending=False)
    winner = str(results_df.iloc[0]["model"])
    selected = fitted[winner]
    validation_prob = selected.predict_proba(X_val)[:, 1]
    thresholds = np.arange(0.20, 0.81, 0.02)
    threshold_scores = [
        (float(t), float(f1_score(y_val, (validation_prob >= t).astype(int), zero_division=0)))
        for t in thresholds
    ]
    best_threshold, _ = max(threshold_scores, key=lambda item: item[1])

    final_metrics = evaluate(winner, selected, X_test, y_test, best_threshold)
    final_metrics["selected_model"] = winner
    final_metrics["validation_model_comparison"] = results_df.to_dict(orient="records")
    final_metrics["fraud_rate_percent"] = float(y.mean() * 100)
    final_metrics["split_sizes"] = {
        "train": len(train), "validation": len(val), "test": len(test)
    }
    final_metrics["feature_count"] = len(FEATURES)
    final_metrics["features"] = FEATURES
    final_metrics["warning"] = (
        "Synthetic data only. These metrics do not establish real-world fraud detection performance."
    )

    joblib.dump(selected, MODELS / "fraud_detection_model_v2_ml.pkl")
    (MODELS / "model_features_v2_ml.txt").write_text("\n".join(FEATURES), encoding="utf-8")
    (REPORTS / "model_evaluation_v2_ml.json").write_text(
        json.dumps(final_metrics, indent=2), encoding="utf-8"
    )
    results_df.to_csv(REPORTS / "model_comparison_v2_ml.csv", index=False)

    # Feature importance/coefficients when supported.
    estimator = selected.named_steps["model"]
    if hasattr(estimator, "feature_importances_"):
        importance = estimator.feature_importances_
    elif hasattr(estimator, "coef_"):
        importance = np.abs(estimator.coef_[0])
    else:
        importance = np.zeros(len(FEATURES))
    pd.DataFrame({"feature": FEATURES, "importance": importance}).sort_values(
        "importance", ascending=False
    ).to_csv(REPORTS / "feature_importance_v2_ml.csv", index=False)

    print("\nDATASET CHECK")
    print("Accounts:", len(registry), "| Transactions:", len(enriched))
    print("Fraud rate:", round(y.mean() * 100, 2), "%")
    print("Features:", len(FEATURES))
    print("Chronological split:", len(train), len(val), len(test))
    print("\nVALIDATION MODEL COMPARISON")
    print(results_df.to_string(index=False))
    print("\nFINAL HELD-OUT TEST")
    for key in ["selected_model", "threshold", "accuracy", "precision", "recall", "f1", "roc_auc", "pr_auc"]:
        print(f"{key}: {final_metrics.get(key)}")
    print("Confusion matrix:", final_metrics["confusion_matrix"])
    print("\nSaved model:", MODELS / "fraud_detection_model_v2_ml.pkl")
    print("Saved report:", REPORTS / "model_evaluation_v2_ml.json")
    print("NOTE:", final_metrics["warning"])

if __name__ == "__main__":
    main()
