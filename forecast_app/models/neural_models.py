from __future__ import annotations

from typing import Dict, List

import pandas as pd
from neuralforecast import NeuralForecast
from neuralforecast.models import NHITS, NBEATS, LSTM

from ..backtesting import tidy_neural_forecast


def build_neural_models(
    model_names: List[str],
    horizon: int,
    season_length: int,
    series_length: int,
) -> List:
    """Create NeuralForecast model instances."""
    models = []
    base_input = season_length * 2 if season_length else horizon * 2
    # Cap input_size to available history while keeping at least the horizon window.
    input_size = max(horizon, min(base_input, max(series_length - horizon, horizon)))
    for name in model_names:
        norm = name.lower()
        if norm == "nhits":
            models.append(
                NHITS(
                    h=horizon,
                    input_size=input_size,
                    start_padding_enabled=True,
                    max_steps=200,
                    val_check_steps=50,
                )
            )
        elif norm == "nbeats":
            models.append(
                NBEATS(
                    h=horizon,
                    input_size=input_size,
                    start_padding_enabled=True,
                    max_steps=200,
                    val_check_steps=50,
                )
            )
        elif norm == "lstm":
            models.append(
                LSTM(
                    h=horizon,
                    input_size=input_size,
                    start_padding_enabled=True,
                    max_steps=200,
                    val_check_steps=50,
                )
            )
        else:
            raise ValueError(f"Unsupported neural model '{name}'.")
    return models


def run_neuralforecast(
    ts_df: pd.DataFrame,
    freq: str,
    horizon: int,
    season_length: int,
    model_names: List[str],
    n_windows: int,
    step_size: int,
) -> Dict:
    """Fit neural models and evaluate via cross-validation."""
    models = build_neural_models(
        model_names=model_names,
        horizon=horizon,
        season_length=season_length,
        series_length=len(ts_df),
    )
    nf = NeuralForecast(models=models, freq=freq)
    nf.fit(df=ts_df)

    future_fcst = nf.predict()
    cv_df = nf.cross_validation(
        df=ts_df,
        h=horizon,
        n_windows=n_windows,
        step_size=step_size,
    )

    forecast_long = tidy_neural_forecast(future_fcst)
    cv_long = tidy_neural_forecast(cv_df)

    return {
        "forecast": forecast_long,
        "cv": cv_long,
    }
