from __future__ import annotations

import numpy as np
import pandas as pd

MetricTable = pd.DataFrame


def rmse(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.sqrt(np.mean(np.square(y_true - y_pred))))


def mae(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.mean(np.abs(y_true - y_pred)))


def mape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    y_true = np.where(y_true == 0, np.nan, y_true)
    return float(np.nanmean(np.abs((y_true - y_pred) / y_true)) * 100)


def smape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    denom = (np.abs(y_true) + np.abs(y_pred)) / 2
    denom = np.where(denom == 0, np.nan, denom)
    return float(np.nanmean(np.abs(y_true - y_pred) / denom) * 100)


def summarize_backtests(cv_long: pd.DataFrame) -> MetricTable:
    """
    Aggregate metrics from a tidy cross-validation dataframe.

    Expected columns:
    - model: model identifier
    - y: actual values
    - y_hat: forecasted values
    """
    if cv_long.empty:
        return pd.DataFrame(columns=["model", "rmse", "mae", "mape", "smape"])

    records = []
    for model, grp in cv_long.groupby("model"):
        y_true = grp["y"].values
        y_pred = grp["y_hat"].values
        records.append(
            {
                "model": model,
                "rmse": rmse(y_true, y_pred),
                "mae": mae(y_true, y_pred),
                "mape": mape(y_true, y_pred),
                "smape": smape(y_true, y_pred),
            }
        )

    metrics = pd.DataFrame.from_records(records)
    return metrics.sort_values("rmse").reset_index(drop=True)
