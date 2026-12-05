
import pandas as pd
import joblib

from pathlib import Path

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score
)

# ---------------------------------------
# 1. Locate prepared datasets
# ---------------------------------------

ROOT = Path(__file__).resolve().parents[1]

DATA_DIR = ROOT / "data" / "processed"
MODEL_DIR = ROOT / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------
# 2. Load training and testing data
# ---------------------------------------

X_train = pd.read_csv(DATA_DIR / "X_train.csv")
X_test = pd.read_csv(DATA_DIR / "X_test.csv")

y_train = pd.read_csv(DATA_DIR / "y_train.csv").squeeze()
y_test = pd.read_csv(DATA_DIR / "y_test.csv").squeeze()

print("HUNTERS SHIELD - RANDOM FOREST TRAINING")
print("---------------------------------------")

print("Training records:", len(X_train))
print("Testing records:", len(X_test))

# ---------------------------------------
# 3. Create the Random Forest model
# ---------------------------------------

model = RandomForestClassifier(
    n_estimators=200,
    max_depth=15,
    min_samples_split=5,
    min_samples_leaf=2,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

# ---------------------------------------
# 4. Train the model
# ---------------------------------------

print("\nTraining model...")

model.fit(X_train, y_train)

print("Model training completed!")

# ---------------------------------------
# 5. Make predictions
# ---------------------------------------

predictions = model.predict(X_test)

# Probability of fraud (class 1)
fraud_probabilities = model.predict_proba(X_test)[:, 1]

# ---------------------------------------
# 6. Evaluate model performance
# ---------------------------------------

accuracy = accuracy_score(y_test, predictions)

precision = precision_score(
    y_test, predictions, zero_division=0
)

recall = recall_score(
    y_test, predictions, zero_division=0
)

f1 = f1_score(
    y_test, predictions, zero_division=0
)

roc_auc = roc_auc_score(
    y_test, fraud_probabilities
)

print("\nMODEL PERFORMANCE")
print("-----------------")

print(f"Accuracy : {accuracy:.4f}")
print(f"Precision: {precision:.4f}")
print(f"Recall   : {recall:.4f}")
print(f"F1 Score : {f1:.4f}")
print(f"ROC AUC  : {roc_auc:.4f}")

# ---------------------------------------
# 7. Confusion matrix
# ---------------------------------------

print("\nCONFUSION MATRIX")

matrix = confusion_matrix(y_test, predictions)

print(matrix)

print("\nClassification Report")

print(
    classification_report(
        y_test,
        predictions,
        target_names=["Genuine", "Fraud"],
        zero_division=0
    )
)

# ---------------------------------------
# 8. Feature importance
# ---------------------------------------

importance = pd.DataFrame({
    "feature": X_train.columns,
    "importance": model.feature_importances_
})

importance = importance.sort_values(
    by="importance",
    ascending=False
)

print("\nTOP 10 IMPORTANT FEATURES")

print(importance.head(10).to_string(index=False))

# ---------------------------------------
# 9. Save trained model
# ---------------------------------------

model_path = MODEL_DIR / "fraud_detection_model.pkl"

joblib.dump(model, model_path)

# Save feature names for future integration
feature_path = MODEL_DIR / "model_features.txt"

feature_path.write_text(
    "\n".join(X_train.columns),
    encoding="utf-8"
)

print("\nMODEL SAVED SUCCESSFULLY")
print("Model:", model_path)
print("Features:", feature_path)

print("\nHUNTERS SHIELD MODEL TRAINING COMPLETED!")
