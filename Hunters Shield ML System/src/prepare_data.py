
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split

# ---------------------------------------
# 1. Locate and load our dataset
# ---------------------------------------

ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = ROOT / "data" / "transactions.csv"
OUTPUT_DIR = ROOT / "data" / "processed"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_PATH)

print("HUNTERS SHIELD - DATA PREPARATION")
print("----------------------------------")

# ---------------------------------------
# 2. Select the features
# ---------------------------------------

FEATURES = [
    "amount_inr",
    "hour",
    "device_known",
    "location_deviation",
    "recipient_known",
    "transactions_last_10min",
    "amount_vs_customer_avg",
    "recipient_risk_score",
    "days_since_first_payee",
    "user_reported_urgency",
    "user_reported_secrecy",
    "pin_or_otp_requested",
    "qr_claims_receive_money",
    "remote_access_requested",
    "screenshot_only_evidence",
    "merchant_payment_confirmed",
    "recent_sim_change_signal",
    "app_integrity_warning",
    "identity_verified_independently",
    "recipient_pass_through_pattern",
    "call_or_message_reported",
    "voice_identity_unverified"
]

TARGET = "is_fraud"

# Check that all required columns exist
required_columns = FEATURES + [TARGET]

missing_columns = [
    column for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(f"Missing columns: {missing_columns}")

# ---------------------------------------
# 3. Create X and y
# ---------------------------------------

X = df[FEATURES].copy()
y = df[TARGET].copy()

print("\nFEATURES AND TARGET")
print("Number of features:", X.shape[1])
print("Number of records:", X.shape[0])

# ---------------------------------------
# 4. Check the data
# ---------------------------------------

if X.isnull().sum().sum() > 0:
    raise ValueError("Missing values found in features.")

if not set(y.unique()).issubset({0, 1}):
    raise ValueError("Target must contain only 0 and 1.")

print("\nDATA CHECKS PASSED")

# ---------------------------------------
# 5. Split training and testing data
# ---------------------------------------

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# ---------------------------------------
# 6. Display split information
# ---------------------------------------

print("\nDATASET SPLIT")
print("Training records:", len(X_train))
print("Testing records:", len(X_test))

print("\nTRAINING LABEL DISTRIBUTION")
print(y_train.value_counts())

print("\nTESTING LABEL DISTRIBUTION")
print(y_test.value_counts())

# ---------------------------------------
# 7. Save prepared datasets
# ---------------------------------------

X_train.to_csv(OUTPUT_DIR / "X_train.csv", index=False)
X_test.to_csv(OUTPUT_DIR / "X_test.csv", index=False)

y_train.to_csv(OUTPUT_DIR / "y_train.csv", index=False)
y_test.to_csv(OUTPUT_DIR / "y_test.csv", index=False)

print("\nPREPARED DATASETS SAVED")
print("Location:", OUTPUT_DIR)

print("\nDATA PREPARATION COMPLETED!")
