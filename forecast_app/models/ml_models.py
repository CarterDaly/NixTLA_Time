from __future__ import annotations

from typing import Dict, List, Optional

import pandas as pd
from mlforecast import MLForecast
from sklearn.ensemble import RandomForestRegressor

from ..backtesting import tidy_predictions
from ..feature_engineering import default_date_features


def build_ml_models(model_names: List[str]) -> Dict[str, object]:
    """Create ML models usable by MLForecast."""
    models: Dict[str, object] = {}
    for name in model_names:
        norm = name.lower()
        if norm == "random_forest":
            models["RandomForest"] = RandomForestRegressor(
                n_estimators=300, max_depth=None, random_state=42, n_jobs=-1
            )
        elif norm == "linear":
            from sklearn.linear_model import LinearRegression

            models["Linear"] = LinearRegression()
        else:
            raise ValueError(f"Unsupported ML model '{name}'. Add it in build_ml_models.")
    return models


def run_mlforecast(
    ts_df: pd.DataFrame,
    freq: str,
    horizon: int,
    model_names: List[str],
    lags: Optional[List[int]] = None,
    date_features: Optional[List[str]] = None,
    n_windows: int = 3,
    step_size: Optional[int] = None,
) -> Dict:
    """Fit MLForecast models and run rolling backtests."""
    lags = lags or [1, 7, 14, 28]
    date_features = date_features or default_date_features(freq)
    models = build_ml_models(model_names=model_names)
    ml = MLForecast(
        models=models,
        freq=freq,
        lags=lags,
        date_features=date_features,
    )

    ml.fit(ts_df)
    future_fcst = ml.predict(h=horizon)

    backtest_df = ml.cross_validation(
        df=ts_df,
        h=horizon,
        n_windows=n_windows,
        step_size=step_size or horizon,
    )

    forecast_long = tidy_predictions(future_fcst, model_columns=list(models.keys()))
    cv_long = tidy_predictions(backtest_df, model_columns=list(models.keys()))

    return {
        "forecast": forecast_long,
        "cv": cv_long,
    }
