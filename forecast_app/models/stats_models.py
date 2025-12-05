from __future__ import annotations

from typing import Dict, List

import pandas as pd
from statsforecast import StatsForecast
from statsforecast.models import AutoARIMA, AutoETS, SeasonalNaive, RandomWalkWithDrift
from utilsforecast.evaluation import evaluate
from utilsforecast.losses import mae as u_mae, mape as u_mape, rmse as u_rmse, smape as u_smape

from ..backtesting import tidy_predictions


def build_stats_models(model_names: List[str], season_length: int) -> List:
    """Create StatsForecast model instances with stable aliases."""
    models = []
    normalized = [name.lower() for name in model_names]

    if "auto_arima" in normalized:
        models.append(AutoARIMA(season_length=season_length, alias="AutoARIMA"))
    if "auto_ets" in normalized:
        models.append(AutoETS(season_length=season_length, alias="AutoETS"))
    if "seasonal_naive" in normalized:
        models.append(SeasonalNaive(season_length=season_length, alias="SeasonalNaive"))
    if "random_walk_drift" in normalized or "rw_drift" in normalized:
        models.append(RandomWalkWithDrift(alias="RandomWalkDrift"))

    if len(models) < 1:
        raise ValueError("At least one StatsForecast model must be specified.")
    return models


def run_statsforecast(
    ts_df: pd.DataFrame,
    freq: str,
    horizon: int,
    season_length: int,
    model_names: List[str],
    n_windows: int,
    step_size: int,
) -> Dict:
    """Fit stats models, generate forecasts, and perform rolling CV."""
    models = build_stats_models(model_names=model_names, season_length=season_length)
    sf = StatsForecast(models=models, freq=freq, n_jobs=-1)

    sf = sf.fit(ts_df)
    future_fcst = sf.predict(h=horizon)

    cv_df = sf.cross_validation(
        df=ts_df,
        h=horizon,
        n_windows=n_windows,
        step_size=step_size,
    )

    model_columns = [m.alias for m in models]
    forecast_long = tidy_predictions(future_fcst, model_columns=model_columns)
    cv_long = tidy_predictions(cv_df, model_columns=model_columns)

    metrics = evaluate(
        cv_df,
        metrics=[u_rmse, u_mae, u_mape, u_smape],
        target_col="y",
    )

    metrics = metrics.rename(columns={"metric": "metric_name"})

    return {
        "forecast": forecast_long,
        "cv": cv_long,
        "metrics": metrics,
    }
