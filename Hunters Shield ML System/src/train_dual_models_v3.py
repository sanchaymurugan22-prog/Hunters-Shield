"""Train two independent Hunters Shield V3 models with chronological splits."""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, average_precision_score, confusion_matrix)

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/"data"; MODELS=ROOT/"models"; REPORTS=ROOT/"reports"
MODELS.mkdir(exist_ok=True); REPORTS.mkdir(exist_ok=True)
FEATURES=[
"amount_inr","transaction_hour","transaction_day_of_week","amount_ratio",
"device_changed","location_changed","unusual_hour","recipient_known",
"previous_transaction_count","minutes_since_previous","customer_history_count",
"customer_prior_avg_amount","customer_prior_max_amount","recipient_prior_tx_count",
"recipient_prior_unique_senders","recipient_prior_total_inflow",
"recipient_prior_unique_sender_ratio","user_reported_urgency",
"call_or_message_reported","identity_verified_independently",
"remote_access_requested","pin_or_otp_requested","qr_claims_receive_money",
"independent_contact_verification"
]
TARGETS={"scam_exposure":"scam_attempt","transaction_fraud":"is_fraud"}
SEED=20261206

def make_models():
    return {
      "random_forest": Pipeline([
        ("imputer",SimpleImputer(strategy="median")),
        ("model",RandomForestClassifier(n_estimators=300,max_depth=12,
         min_samples_leaf=8,class_weight="balanced_subsample",
         random_state=SEED,n_jobs=-1))
      ]),
      "logistic_regression": Pipeline([
        ("imputer",SimpleImputer(strategy="median")),
        ("scaler",StandardScaler()),
        ("model",LogisticRegression(max_iter=1500,class_weight="balanced",
                                    random_state=SEED))
      ])
    }

def metrics(y,p,t):
    pred=(p>=t).astype(int)
    return {"threshold":float(t),
      "accuracy":float(accuracy_score(y,pred)),
      "precision":float(precision_score(y,pred,zero_division=0)),
      "recall":float(recall_score(y,pred,zero_division=0)),
      "f1":float(f1_score(y,pred,zero_division=0)),
      "roc_auc":float(roc_auc_score(y,p)) if pd.Series(y).nunique()==2 else None,
      "pr_auc":float(average_precision_score(y,p)),
      "confusion_matrix":confusion_matrix(y,pred).tolist()}

def main():
    path=DATA/"transactions_v3_dual_target.csv"
    if not path.exists():
        raise FileNotFoundError("Run python src/build_dual_target_dataset_v3.py first.")
    df=pd.read_csv(path).sort_values(["timestamp","transaction_id"]).reset_index(drop=True)
    missing=[c for c in FEATURES+list(TARGETS.values()) if c not in df.columns]
    if missing: raise ValueError(f"Missing columns: {missing}")
    n=len(df); a=int(n*.70); b=int(n*.85)
    train,val,test=df.iloc[:a],df.iloc[a:b],df.iloc[b:]
    Xtr=train[FEATURES].replace([np.inf,-np.inf],np.nan)
    Xv=val[FEATURES].replace([np.inf,-np.inf],np.nan)
    Xt=test[FEATURES].replace([np.inf,-np.inf],np.nan)
    results={}
    for model_name,target in TARGETS.items():
        ytr=train[target].astype(int); yv=val[target].astype(int); yt=test[target].astype(int)
        if min(ytr.sum(), yv.sum(), yt.sum()) == 0:
            raise ValueError(f"One split has no positive examples for {target}.")
        candidates={}
        for name,model in make_models().items():
            print(f"Training {model_name}: {name}")
            model.fit(Xtr,ytr)
            pv=model.predict_proba(Xv)[:,1]
            thresholds=np.arange(.10,.91,.02)
            best=max(((float(t),float(f1_score(yv,(pv>=t).astype(int),zero_division=0)))
                      for t in thresholds),key=lambda z:z[1])
            candidates[name]=(best[1],model,best[0])
        winner=max(candidates,key=lambda k:candidates[k][0])
        _,selected,threshold=candidates[winner]
        pt=selected.predict_proba(Xt)[:,1]
        report=metrics(yt,pt,threshold)
        report.update({"selected_model":winner,"target":target,
          "train_rows":len(train),"validation_rows":len(val),"test_rows":len(test),
          "positive_rate_all_percent":round(df[target].mean()*100,3),
          "warning":"Synthetic data only; metrics do not establish real-world performance."})
        joblib.dump(selected,MODELS/f"{model_name}_v3.pkl")
        results[model_name]=report
        print(f"\n{model_name} test metrics: {json.dumps(report,indent=2)}")
    (MODELS/"model_features_v3.json").write_text(json.dumps(FEATURES,indent=2),encoding="utf-8")
    (REPORTS/"model_evaluation_v3.json").write_text(json.dumps(results,indent=2),encoding="utf-8")
    print("\nBoth V3 models and reports saved.")
    print("Test split is chronological and was not used for threshold selection.")
    print("Synthetic data only.")

if __name__=="__main__": main()
