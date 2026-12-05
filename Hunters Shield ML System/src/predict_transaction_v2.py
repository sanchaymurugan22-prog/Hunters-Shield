"""Score new Hunters Shield V2 transactions using the saved synthetic ML model."""
from pathlib import Path
import argparse
import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "fraud_detection_model_v2_ml.pkl"
FEATURE_PATH = ROOT / "models" / "model_features_v2_ml.txt"
DEFAULT_THRESHOLD = 0.58
VERIFY_THRESHOLD = 0.25

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="CSV containing all model features")
    parser.add_argument("--output", default="data/predictions_v2_ml.csv")
    args = parser.parse_args()

    if not MODEL_PATH.exists() or not FEATURE_PATH.exists():
        raise FileNotFoundError("Train the V2 model first by running src/build_ml_pipeline_v2.py")

    features = FEATURE_PATH.read_text(encoding="utf-8").splitlines()
    incoming = pd.read_csv(args.input)
    missing = [c for c in features if c not in incoming.columns]
    if missing:
        raise ValueError(f"Input CSV is missing model features: {missing}")

    model = joblib.load(MODEL_PATH)
    probabilities = model.predict_proba(incoming[features])[:, 1]
    result = incoming.copy()
    result["fraud_probability"] = probabilities
    result["risk_decision"] = [
        "BLOCK_RECOMMENDATION" if p >= DEFAULT_THRESHOLD
        else "VERIFY" if p >= VERIFY_THRESHOLD
        else "ALLOW"
        for p in probabilities
    ]
    output = Path(args.output)
    if not output.is_absolute():
        output = ROOT / output
    output.parent.mkdir(parents=True, exist_ok=True)
    result.to_csv(output, index=False)
    print(f"Scored {len(result)} transactions.")
    print(result[["fraud_probability", "risk_decision"]].head(10).to_string(index=False))
    print(f"Saved predictions to: {output}")
    print("Prototype only: this does not block or control any real UPI payment.")

if __name__ == "__main__":
    main()
