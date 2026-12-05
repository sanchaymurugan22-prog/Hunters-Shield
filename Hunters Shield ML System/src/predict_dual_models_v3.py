"""Score a CSV containing the 24 V3 model features."""
import argparse
import json
from pathlib import Path
import pandas as pd
from risk_engine_v3 import assess
from model_config_v3 import FEATURES

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--input",required=True)
    parser.add_argument("--output",default="data/predictions_v3.csv")
    args=parser.parse_args()
    df=pd.read_csv(args.input)
    missing=[c for c in FEATURES if c not in df.columns]
    if missing: raise ValueError(f"Input missing model features: {missing}")
    from risk_engine_v3 import load_engine
    models,thresholds=load_engine()
    rows=[]
    for _,r in df.iterrows():
        result=assess(r.to_dict(),models,thresholds)
        rows.append(result)
    out=pd.concat([df.reset_index(drop=True),pd.DataFrame(rows)],axis=1)
    path=Path(args.output); path.parent.mkdir(parents=True,exist_ok=True)
    out.to_csv(path,index=False)
    print(f"Scored {len(out)} transactions.")
    print(out["risk_decision"].value_counts().to_string())
    print(f"Saved: {path}")
    print("Prototype only: no real payment is blocked or controlled.")
if __name__=="__main__": main()
