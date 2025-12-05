from __future__ import annotations

import io
from typing import Optional, Tuple

import pandas as pd

from .config import ForecastConfig
from . import preprocessing


class DataValidationError(ValueError):
    """Raised when uploaded data does not satisfy time series requirements."""


def infer_frequency(series: pd.Series) -> Optional[str]:
    """Infer frequency code from a datetime series."""
    series = pd.to_datetime(series).sort_values()
    try:
        return pd.infer_freq(series)
    except ValueError:
        return None


def load_csv_timeseries(
    csv_source,
    date_col: str,
    target_col: str,
    freq: Optional[str] = None,
) -> Tuple[pd.DataFrame, Optional[str]]:
    """
    Load a CSV as a univariate time series.

    Args:
        csv_source: Path, file-like bytes, or CSV string.
        date_col: Column containing timestamps.
        target_col: Column containing the numeric target.
        freq: Optional pandas offset alias; inferred when not provided.

    Returns:
        Tuple of (clean dataframe with ds/y, resolved frequency code).
    """
    if isinstance(csv_source, pd.DataFrame):
        df = csv_source
    else:
        try:
            df = pd.read_csv(csv_source)
        except Exception as exc:
            raise DataValidationError(f"Unable to read CSV: {exc}") from exc

    return prepare_timeseries_dataframe(
        df,
        date_col=date_col,
        target_col=target_col,
        freq=freq,
    )


def prepare_timeseries_dataframe(
    df: pd.DataFrame,
    date_col: str,
    target_col: str,
    freq: Optional[str] = None,
    unique_id: str = "series_1",
) -> Tuple[pd.DataFrame, Optional[str]]:
    """Validate and standardize a dataframe to [unique_id, ds, y]."""
    if date_col not in df.columns or target_col not in df.columns:
        raise DataValidationError(
            f"Missing columns. Found {list(df.columns)}, expected {date_col} and {target_col}"
        )

    work_df = df[[date_col, target_col]].copy()
    work_df[date_col] = pd.to_datetime(work_df[date_col], errors="coerce")
    work_df[target_col] = pd.to_numeric(work_df[target_col], errors="coerce")

    if work_df[date_col].isna().any():
        raise DataValidationError("Date column contains invalid or missing timestamps.")

    # Basic cleaning: sort and drop obvious empties
    work_df = work_df.sort_values(date_col).dropna(subset=[target_col])

    resolved_freq = freq or infer_frequency(work_df[date_col])
    if resolved_freq is None:
        raise DataValidationError(
            "Could not infer series frequency. Please provide freq explicitly (e.g., 'D', 'W', 'MS')."
        )

    work_df = preprocessing.fill_missing_dates(work_df, date_col=date_col, freq=resolved_freq)

    work_df = work_df.rename(columns={date_col: "ds", target_col: "y"})
    work_df["unique_id"] = unique_id
    work_df = work_df[["unique_id", "ds", "y"]]

    return work_df, resolved_freq


def apply_fill_strategy(df: pd.DataFrame, strategy: str) -> pd.DataFrame:
    """Handle missing values according to config."""
    if strategy == "drop":
        return df.dropna(subset=["y"])
    if strategy == "bfill":
        return df.assign(y=df["y"].bfill())
    return df.assign(y=df["y"].ffill())


def load_with_config(
    csv_source,
    config: ForecastConfig,
) -> Tuple[pd.DataFrame, str]:
    """Convenience wrapper that applies the ForecastConfig defaults."""
    df, freq = load_csv_timeseries(
        csv_source=csv_source,
        date_col=config.date_col,
        target_col=config.target_col,
        freq=config.freq,
    )
    df = apply_fill_strategy(df, strategy=config.fill_strategy)
    return df, freq
