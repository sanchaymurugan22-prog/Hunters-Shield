
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

# Locate the project and load the dataset
ROOT = Path(__file__).resolve().parents[1]
df = pd.read_csv(ROOT / "data" / "transactions.csv")

# Create a folder for our graphs
PLOT_DIR = ROOT / "data" / "plots"
PLOT_DIR.mkdir(parents=True, exist_ok=True)

print("Creating Hunters Shield dataset graphs...")

# --------------------------------
# GRAPH 1: Genuine vs Fraud
# --------------------------------

labels = df["is_fraud"].value_counts().sort_index()

plt.figure(figsize=(7, 5))
plt.bar(
    ["Genuine", "Fraud"],
    [labels.get(0, 0), labels.get(1, 0)]
)
plt.title("Genuine vs Fraud Transactions")
plt.ylabel("Number of Transactions")
plt.tight_layout()
plt.savefig(PLOT_DIR / "01_transaction_labels.png")
plt.close()


# --------------------------------
# GRAPH 2: All 12 Scam Categories
# --------------------------------

fraud = df[df["is_fraud"] == 1]

category_counts = fraud["scam_category"].value_counts()

plt.figure(figsize=(10, 7))
category_counts.sort_values().plot(kind="barh")
plt.title("Fraud Transactions by Primary Scam Category")
plt.xlabel("Number of Transactions")
plt.tight_layout()
plt.savefig(PLOT_DIR / "02_scam_categories.png")
plt.close()


# --------------------------------
# GRAPH 3: Transaction Amounts
# --------------------------------

plt.figure(figsize=(7, 5))

genuine_amounts = df[df["is_fraud"] == 0]["amount_inr"]
fraud_amounts = df[df["is_fraud"] == 1]["amount_inr"]

plt.boxplot(
    [genuine_amounts, fraud_amounts],
    tick_labels=["Genuine", "Fraud"],
    showfliers=False
)

plt.title("Transaction Amount Comparison")
plt.ylabel("Amount (INR)")
plt.tight_layout()
plt.savefig(PLOT_DIR / "03_transaction_amounts.png")
plt.close()


# --------------------------------
# GRAPH 4: Device and Location
# --------------------------------

comparison = df.groupby("is_fraud")[
    ["device_known", "location_deviation"]
].mean() * 100

comparison.index = ["Genuine", "Fraud"]

comparison.plot(kind="bar", figsize=(8, 5))

plt.title("Device and Location Behaviour")
plt.ylabel("Percentage of Transactions")
plt.xlabel("Transaction Type")
plt.xticks(rotation=0)
plt.tight_layout()
plt.savefig(PLOT_DIR / "04_device_location.png")
plt.close()


# --------------------------------
# GRAPH 5: Transaction Velocity
# --------------------------------

plt.figure(figsize=(8, 5))

plt.hist(
    df[df["is_fraud"] == 0]["transactions_last_10min"],
    bins=15,
    alpha=0.6,
    label="Genuine"
)

plt.hist(
    df[df["is_fraud"] == 1]["transactions_last_10min"],
    bins=15,
    alpha=0.6,
    label="Fraud"
)

plt.title("Transaction Velocity Comparison")
plt.xlabel("Transactions in the Last 10 Minutes")
plt.ylabel("Frequency")
plt.legend()
plt.tight_layout()
plt.savefig(PLOT_DIR / "05_transaction_velocity.png")
plt.close()


# --------------------------------
# GRAPH 6: Behaviour Feature Comparison
# --------------------------------

features = [
    "amount_vs_customer_avg",
    "recipient_risk_score",
    "transactions_last_10min",
    "user_reported_urgency",
    "user_reported_secrecy",
    "remote_access_requested"
]

medians = df.groupby("is_fraud")[features].median().T
medians.columns = ["Genuine", "Fraud"]

medians.plot(kind="bar", figsize=(11, 6))

plt.title("Behaviour Feature Comparison")
plt.ylabel("Median Feature Value")
plt.xticks(rotation=35, ha="right")
plt.tight_layout()
plt.savefig(PLOT_DIR / "06_behaviour_comparison.png")
plt.close()

print("\nAll six graphs created successfully!")
print("Graph folder:", PLOT_DIR)
