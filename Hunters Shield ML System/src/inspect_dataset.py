
import pandas as pd
from pathlib import Path

# Locate and load our dataset
project_root = Path(__file__).resolve().parents[1]
file_path = project_root / "data" / "transactions.csv"

df = pd.read_csv(file_path)

print("\n===== HUNTERS SHIELD DATASET INSPECTION =====")

# 1. Dataset dimensions
print("\n1. DATASET SIZE")
print("Rows:", df.shape[0])
print("Columns:", df.shape[1])

# 2. Genuine and fraud counts
print("\n2. TRANSACTION LABELS")
print(df["is_fraud"].value_counts())

# 3. All scam categories
print("\n3. SCAM CATEGORY COVERAGE")
fraud_data = df[df["is_fraud"] == 1]

print(fraud_data["scam_category"].value_counts())

# 4. Number of different combinations
print("\n4. SCAM COMBINATIONS")
print(
    "Unique fraud combinations:",
    fraud_data["scenario_combo"].nunique()
)

print("\nMost common combinations:")
print(
    fraud_data["scenario_combo"]
    .value_counts()
    .head(20)
)

# 5. Missing values
print("\n5. MISSING VALUES")
print(df.isnull().sum())

# 6. Duplicate transactions
print("\n6. DUPLICATE TRANSACTIONS")
print("Duplicate transaction IDs:", 
      df["transaction_id"].duplicated().sum())

# 7. Genuine transactions with unusual signals
print("\n7. UNUSUAL GENUINE TRANSACTIONS")

genuine = df[df["is_fraud"] == 0]

unusual_genuine = genuine[
    (genuine["device_known"] == 0)
    | (genuine["location_deviation"] == 1)
    | (genuine["transactions_last_10min"] >= 4)
    | (genuine["amount_vs_customer_avg"] >= 3)
]

print("Unusual but genuine:", len(unusual_genuine))

print("\n===== INSPECTION COMPLETED =====")
