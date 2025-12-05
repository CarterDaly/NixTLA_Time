from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from .config import ForecastConfig
from .data_loader import load_with_config
from .evaluation import summarize_backtests
from .models.stats_models import run_statsforecast
from .models.neural_models import run_neuralforecast
from .models.ml_models import run_mlforecast


@dataclass
class PipelineResult:
    freq: str
    season_length: int
    forecasts: pd.DataFrame
    backtests: pd.DataFrame
    leaderboard: pd.DataFrame
    sources: Dict[str, Dict[str, pd.DataFrame]]
    actuals: pd.DataFrame
    holdout_forecasts: pd.DataFrame
    holdout_leaderboard: pd.DataFrame


def _default_season_length(freq: str) -> int:
    """Heuristic season length based on frequency."""
    freq = freq.upper()
    if freq.startswith("H"):
        return 24
    if freq.startswith("D"):
        return 7
    if freq.startswith("W"):
        return 52
    if freq.startswith("M"):
        return 12
    if freq.startswith("Q"):
        return 4
    return 1


def _merge_frames(frames: List[pd.DataFrame]) -> pd.DataFrame:
    return (
        pd.concat(frames, ignore_index=True)
        if frames
        else pd.DataFrame(columns=["unique_id", "ds", "model", "y_hat"])
    )


def _split_holdout_fractional(ts_df: pd.DataFrame, horizon: int, fraction: Optional[float]) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Tail holdout sized to the forecast horizon to align future predictions with the series end.
    The fraction parameter is ignored here to avoid misalignment.
    """
    n = len(ts_df)
    if n < 5:
        return ts_df, pd.DataFrame(columns=ts_df.columns)
    holdout_len = min(max(horizon, 1), n - 1)
    return ts_df.iloc[: n - holdout_len], ts_df.iloc[n - holdout_len :]


def _evaluate_holdout(forecasts: pd.DataFrame, holdout_df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute metrics on holdout tail per model.
    """
    if forecasts.empty or holdout_df.empty:
        return pd.DataFrame(columns=["model", "rmse", "mae", "mape", "smape"])

    merged = forecasts.merge(holdout_df[["ds", "y"]], on="ds", how="left")
    merged = merged.dropna(subset=["y_hat", "y"])

    def mape_fn(y_true, y_pred):
        mask = y_true != 0
        if not mask.any():
            return np.nan
        return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100

    def smape_fn(y_true, y_pred):
        denom = np.abs(y_true) + np.abs(y_pred)
        mask = denom != 0
        if not mask.any():
            return np.nan
        return np.mean(200 * np.abs(y_pred[mask] - y_true[mask]) / denom[mask])

    records = []
    for model, grp in merged.groupby("model"):
        y_true = grp["y"].to_numpy()
        y_pred = grp["y_hat"].to_numpy()
        records.append(
            {
                "model": model,
                "rmse": float(np.sqrt(np.mean((y_true - y_pred) ** 2))),
                "mae": float(np.mean(np.abs(y_true - y_pred))),
                "mape": float(mape_fn(y_true, y_pred)),
                "smape": float(smape_fn(y_true, y_pred)),
            }
        )
    return pd.DataFrame(records).sort_values(by="rmse")


def _filter_holdout_forecasts(forecasts: pd.DataFrame, holdout_df: pd.DataFrame) -> pd.DataFrame:
    """
    Keep forecast points whose timestamps intersect with the holdout actuals.
    """
    if forecasts.empty or holdout_df.empty:
        return pd.DataFrame(columns=forecasts.columns)
    holdout_ds = set(holdout_df["ds"])
    filtered = forecasts[forecasts["ds"].isin(holdout_ds)].copy()
    return filtered.sort_values(["model", "ds"]).reset_index(drop=True)


def run_pipeline(csv_source, config: ForecastConfig) -> PipelineResult:
    """
    Full orchestration: load data, train selected models, backtest, and aggregate metrics.
    """
    ts_df, inferred_freq = load_with_config(csv_source, config=config)
    freq = config.freq or inferred_freq
    season_length = config.season_length or _default_season_length(freq)
    step_size = config.backtest.step_size or config.horizon
    train_df, holdout_df = _split_holdout_fractional(
        ts_df, horizon=config.horizon, fraction=config.holdout_fraction
    )
    holdout_eval = holdout_df.copy()

    forecast_frames: List[pd.DataFrame] = []
    holdout_frames: List[pd.DataFrame] = []
    cv_frames: List[pd.DataFrame] = []
    sources: Dict[str, Dict[str, pd.DataFrame]] = {}

    if config.model.neural_models:
        neural_res = run_neuralforecast(
            ts_df=train_df,
            freq=freq,
            horizon=config.horizon,
            season_length=season_length,
            model_names=config.model.neural_models,
            n_windows=config.backtest.n_windows,
            step_size=step_size,
        )
        forecast_frames.append(neural_res["forecast"].assign(engine="neuralforecast"))
        cv_frames.append(neural_res["cv"].assign(engine="neuralforecast"))
        sources["neuralforecast"] = neural_res
        if not holdout_eval.empty:
            holdout_frames.append(neural_res["forecast"].assign(engine="neuralforecast"))

    if config.model.stats_models:
        stats_res = run_statsforecast(
            ts_df=train_df,
            freq=freq,
            horizon=config.horizon,
            season_length=season_length,
            model_names=config.model.stats_models,
            n_windows=config.backtest.n_windows,
            step_size=step_size,
        )
        forecast_frames.append(stats_res["forecast"].assign(engine="statsforecast"))
        cv_frames.append(stats_res["cv"].assign(engine="statsforecast"))
        sources["statsforecast"] = stats_res
        if not holdout_eval.empty:
            holdout_frames.append(stats_res["forecast"].assign(engine="statsforecast"))

    if config.model.ml_models:
        ml_res = run_mlforecast(
            ts_df=train_df,
            freq=freq,
            horizon=config.horizon,
            model_names=config.model.ml_models,
            lags=config.model.ml_lags,
            date_features=config.model.ml_date_features,
            n_windows=config.backtest.n_windows,
            step_size=step_size,
        )
        forecast_frames.append(ml_res["forecast"].assign(engine="mlforecast"))
        cv_frames.append(ml_res["cv"].assign(engine="mlforecast"))
        sources["mlforecast"] = ml_res
        if not holdout_eval.empty:
            holdout_frames.append(ml_res["forecast"].assign(engine="mlforecast"))

    forecasts = _merge_frames(forecast_frames)
    holdout_forecasts_raw = _merge_frames(holdout_frames)
    holdout_forecasts = _filter_holdout_forecasts(holdout_forecasts_raw, holdout_eval)
    backtests = _merge_frames(cv_frames)
    leaderboard = summarize_backtests(backtests)
    holdout_leaderboard = _evaluate_holdout(holdout_forecasts, holdout_eval)

    return PipelineResult(
        freq=freq,
        season_length=season_length,
        forecasts=forecasts,
        backtests=backtests,
        leaderboard=leaderboard,
        sources=sources,
        actuals=ts_df,
        holdout_forecasts=holdout_forecasts,
        holdout_leaderboard=holdout_leaderboard,
    )
