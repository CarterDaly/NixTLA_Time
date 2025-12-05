from __future__ import annotations

import pandas as pd
from typing import Tuple


def fill_missing_dates(df: pd.DataFrame, date_col: str, freq: str) -> pd.DataFrame:
    """
    Reindex the dataframe to a regular frequency to avoid gaps during modeling.
    Missing target values are left as NaN for downstream filling.
    """
    ts = df.copy()
    ts[date_col] = pd.to_datetime(ts[date_col])
    ts = ts.set_index(date_col).asfreq(freq)
    ts[date_col] = ts.index
    return ts.reset_index(drop=True)


def train_test_split_by_horizon(df: pd.DataFrame, horizon: int) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Split dataframe into train/test using the most recent observations as holdout.
    """
    if horizon <= 0:
        raise ValueError("horizon must be positive")
    if len(df) <= horizon:
        raise ValueError("Not enough observations to create a holdout set.")
    return df.iloc[:-horizon], df.iloc[-horizon:]
