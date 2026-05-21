import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest

def run_eda(df):
    numeric = df.select_dtypes(include=np.number)
    stats = {}
    for col in numeric.columns:
        stats[col] = {
            "mean": round(float(numeric[col].mean()), 2),
            "median": round(float(numeric[col].median()), 2),
            "std": round(float(numeric[col].std()), 2),
            "min": round(float(numeric[col].min()), 2),
            "max": round(float(numeric[col].max()), 2),
            "nulls": int(df[col].isnull().sum())
        }
    return stats

def detect_anomalies(df):
    numeric = df.select_dtypes(include=np.number)
    if numeric.empty or len(numeric) < 10:
        return []
    clf = IsolationForest(contamination=0.1, random_state=42)
    preds = clf.fit_predict(numeric.fillna(0))
    return [int(i) for i, p in enumerate(preds) if p == -1]