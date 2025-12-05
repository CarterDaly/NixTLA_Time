from __future__ import annotations

import pandas as pd
from typing import List


def tidy_predictions(pred_df: pd.DataFrame, model_columns: List[str]) -> pd.DataFrame:
    """
    Melt wide-format forecast outputs into tidy long format with y_hat.
    """
    id_vars = [col for col in ["unique_id", "ds", "cutoff", "origin", "y"] if col in pred_df.columns]
    melted = pred_df.melt(
        id_vars=id_vars,
        value_vars=model_columns,
        var_name="model",
        value_name="y_hat",
    )
    # Normalize origin column name
    if "cutoff" in melted.columns and "origin" not in melted.columns:
        melted = melted.rename(columns={"cutoff": "origin"})
    return melted


def tidy_neural_forecast(pred_df: pd.DataFrame) -> pd.DataFrame:
    """
    NeuralForecast returns columns named y_hat-<model>. Convert to tidy format.
    """
    id_vars = [col for col in ["unique_id", "ds", "cutoff", "origin", "y"] if col in pred_df.columns]
    candidate_cols = [c for c in pred_df.columns if c not in id_vars]
    model_columns = [c for c in candidate_cols if c.startswith("y_hat")] or candidate_cols

    tidy = pred_df.melt(id_vars=id_vars, value_vars=model_columns, var_name="model", value_name="y_hat")
    tidy["model"] = tidy["model"].str.replace("y_hat-", "", regex=False).str.replace("y_hat_", "", regex=False)
    if "cutoff" in tidy.columns and "origin" not in tidy.columns:
        tidy = tidy.rename(columns={"cutoff": "origin"})
    return tidy
