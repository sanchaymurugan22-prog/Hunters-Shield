# ML system

Built in steps 9–11 of the [build plan](../docs/build-plan.md).

```
data_generation/   Synthetic dataset generator: ~8 lakh payments, 35 scam types,
                   difficulty L1 (obvious) to L5 (very hard), user types
                   (home, shop owner, night worker, student, new user, senior)
training/          Models: payment patterns (LightGBM/XGBoost), scam text,
                   mule-account graph (NetworkX), anomaly (Isolation Forest),
                   personal habits, and the fusion model that gives the Shield Score
notebooks/         Colab/Kaggle notebooks for heavy training runs
models/            Trained model files (not in Git; rebuilt from code)
```

Only synthetic data is used. No real person's payment data is ever stored here.

Main measures: recall at each difficulty level (L1–L5), and how many real payments get stopped by
mistake per 100 (kept as low as possible so the app is not annoying).
