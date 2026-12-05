
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

customers = pd.read_csv(DATA_DIR / "customers_v2.csv")

transactions = pd.read_csv(
    DATA_DIR / "transaction_history_v2.csv"
)

print("\n========== VERSION 2 DATA VALIDATION ==========")

# Check dataset sizes
print("\n1. DATASET SIZE")

print("Customers:", len(customers))
print("Transactions:", len(transactions))

# Check unique IDs
print("\n2. UNIQUE ID CHECK")

print("Unique customer IDs:", customers["customer_id"].nunique())

print(
    "Unique transaction IDs:",
    transactions["transaction_id"].nunique()
)

# Check missing values
print("\n3. MISSING VALUE CHECK")

print("Missing customer values:", customers.isnull().sum().sum())

print("Missing transaction values:", transactions.isnull().sum().sum())

# Check duplicate transaction IDs
print("\n4. DUPLICATE CHECK")

print(
    "Duplicate transaction IDs:",
    transactions["transaction_id"].duplicated().sum()
)

# Check transaction distribution
print("\n5. CUSTOMER TRANSACTION DISTRIBUTION")

counts = transactions.groupby("customer_id").size()

print("Customers with zero transactions:", 
      len(customers) - len(counts))

print("Minimum transactions per customer:", counts.min())

print("Maximum transactions per customer:", counts.max())

print("Average transactions per customer:", round(counts.mean(), 2))

# Check chronological order
print("\n6. CHRONOLOGICAL ORDER CHECK")

timestamps = pd.to_datetime(transactions["timestamp"])

print(
    "Transactions sorted by timestamp:",
    timestamps.is_monotonic_increasing
)

# Check previous transaction counts
print("\n7. CUSTOMER HISTORY CHECK")

ordered = transactions.sort_values(
    ["customer_id", "timestamp"]
)

expected_counts = (
    ordered.groupby("customer_id").cumcount()
)

actual_counts = ordered["previous_transaction_count"]

print(
    "Previous transaction counts correct:",
    expected_counts.reset_index(drop=True).equals(
        actual_counts.reset_index(drop=True)
    )
)

print("\n========== VALIDATION COMPLETED ==========")
