
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

df = pd.read_csv(
    DATA_DIR / "transactions_v2_labelled.csv"
)

print("\n========== FRAUD SCENARIO AUDIT ==========")

# 1. Verify labels
print("\n1. LABEL COUNTS")

print(df["is_fraud"].value_counts().sort_index())

print("\n2. FRAUD RATE")

print(
    round(df["is_fraud"].mean() * 100, 2),
    "%"
)

# 2. Check scenario distribution
print("\n3. FRAUD SCENARIO DISTRIBUTION")

print(
    df["fraud_scenario"].value_counts().to_string()
)

# 3. Compare risk signals
signals = [
    "device_changed",
    "location_changed",
    "unusual_hour",
    "user_reported_urgency",
    "call_or_message_reported",
    "identity_verified_independently"
]

print("\n4. SIGNAL COMPARISON")

comparison = df.groupby("is_fraud")[signals].mean() * 100

comparison.index = ["Genuine (%)", "Fraud (%)"]

print(comparison.round(2).to_string())

# 4. Check customer and transaction IDs
print("\n5. DATA INTEGRITY")

print("Duplicate transaction IDs:",
      df["transaction_id"].duplicated().sum())

print("Missing values:",
      df.isnull().sum().sum())

print("Unique customers:",
      df["customer_id"].nunique())

# 5. Check amount distributions
print("\n6. TRANSACTION AMOUNT COMPARISON")

print(
    df.groupby("is_fraud")["amount_inr"]
    .describe()
    .round(2)
    .to_string()
)

print("\n========== AUDIT COMPLETED ==========")
