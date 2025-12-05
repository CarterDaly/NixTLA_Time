from __future__ import annotations

import io
from typing import Optional

import pandas as pd
from fastapi import Body, FastAPI, File, Form, HTTPException, UploadFile, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from forecast_app.config import BacktestConfig, ForecastConfig, ModelConfig, load_config, save_config
from forecast_app.pipeline import run_pipeline
from sample_data import DATASETS, get_sample_data

app = FastAPI(title="Nixtla Forecasting Backend", version="0.1.0")

# Allow local dev UIs (e.g., Next.js) to call the API easily.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ModelSelection(BaseModel):
    stats_models: list[str] = Field(default_factory=lambda: ["auto_arima", "auto_ets", "seasonal_naive"])
    ml_models: list[str] = Field(default_factory=lambda: ["random_forest"])
    neural_models: list[str] = Field(default_factory=lambda: ["nhits"])
    ml_lags: list[int] = Field(default_factory=lambda: [1, 7, 14, 28])
    ml_date_features: list[str] = Field(default_factory=lambda: ["dayofweek", "week", "month"])
    ml_max_horizon: Optional[int] = None


class BacktestSettings(BaseModel):
    n_windows: int = 3
    step_size: Optional[int] = None


class ForecastRequest(BaseModel):
    date_col: str
    target_col: str
    horizon: int
    freq: Optional[str] = None
    season_length: Optional[int] = None
    fill_strategy: str = "ffill"
    holdout_fraction: Optional[float] = None  # 0.2 => 20% tail
    model: ModelSelection = ModelSelection()
    backtest: BacktestSettings = BacktestSettings()
    sample_dataset: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/sample-datasets")
def sample_datasets():
    return {name: meta for name, meta in DATASETS.items()}


@app.get("/dataset/columns")
def dataset_columns(name: str):
    """
    Return column names and dtypes for a sample dataset. Useful for UI dropdowns.
    """
    try:
        df, _ = get_sample_data(name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    columns = [{"name": col, "dtype": str(dtype)} for col, dtype in zip(df.columns, df.dtypes)]
    return {"columns": columns}


@app.get("/dataset/preview")
def dataset_preview(name: str, limit: int = 500):
    """
    Return a lightweight preview of a sample dataset for UI plotting.
    """
    try:
        df, _ = get_sample_data(name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    df = df.head(limit)
    return {"rows": df.to_dict(orient="records")}


@app.post("/config/save")
def save_configuration(config: ForecastRequest, path: str = "forecast_config.json"):
    cfg = ForecastConfig(
        date_col=config.date_col,
        target_col=config.target_col,
        horizon=config.horizon,
        freq=config.freq,
        season_length=config.season_length,
        fill_strategy=config.fill_strategy,
        holdout_fraction=config.holdout_fraction,
        model=ModelConfig(
            stats_models=config.model.stats_models,
            ml_models=config.model.ml_models,
            neural_models=config.model.neural_models,
            ml_lags=config.model.ml_lags,
            ml_date_features=config.model.ml_date_features,
            ml_max_horizon=config.model.ml_max_horizon,
        ),
        backtest=BacktestConfig(
            n_windows=config.backtest.n_windows,
            step_size=config.backtest.step_size,
        ),
    )
    save_path = save_config(cfg, path=path)
    return {"path": str(save_path)}


@app.get("/config/load")
def load_configuration(path: str = "forecast_config.json"):
    cfg = load_config(path)
    return cfg.to_dict()


@app.post("/forecast")
async def forecast(
    request: Request,
    file: UploadFile | None = File(default=None),
    config: str | None = Form(default=None),
):
    """
    Main forecasting endpoint.

    - Accepts an uploaded CSV (multipart) OR a sample_dataset name.
    - Returns forecasts, backtests, and leaderboard metrics.
    """
    csv_source = None

    if file:
        content = await file.read()
        csv_source = io.BytesIO(content)

    payload_obj = None
    if config is not None:
        payload_obj = ForecastRequest.parse_raw(config)
    if payload_obj is None:
        if request.headers.get("content-type", "").startswith("application/json"):
            try:
                body = await request.json()
                payload_obj = ForecastRequest(**body)
            except Exception:
                payload_obj = None
    if payload_obj is None:
        raise HTTPException(status_code=400, detail="Payload is required.")

    if csv_source is None and payload_obj.sample_dataset:
        try:
            sample_df, meta = get_sample_data(payload_obj.sample_dataset)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        csv_source = sample_df
        # Override defaults with sample metadata when provided
        if payload_obj.freq is None:
            payload_obj.freq = meta["freq"]
        if payload_obj.season_length is None:
            payload_obj.season_length = meta["season_length"]
    if csv_source is None:
        raise HTTPException(status_code=400, detail="Provide a CSV file or a sample_dataset name.")

    forecast_cfg = ForecastConfig(
        date_col=payload_obj.date_col,
        target_col=payload_obj.target_col,
        horizon=payload_obj.horizon,
        freq=payload_obj.freq,
        season_length=payload_obj.season_length,
        fill_strategy=payload_obj.fill_strategy,
        holdout_fraction=payload_obj.holdout_fraction,
        model=ModelConfig(
            stats_models=payload_obj.model.stats_models,
            ml_models=payload_obj.model.ml_models,
            neural_models=payload_obj.model.neural_models,
            ml_lags=payload_obj.model.ml_lags,
            ml_date_features=payload_obj.model.ml_date_features,
            ml_max_horizon=payload_obj.model.ml_max_horizon,
        ),
        backtest=BacktestConfig(
            n_windows=payload_obj.backtest.n_windows,
            step_size=payload_obj.backtest.step_size,
        ),
    )

    try:
        result = run_pipeline(csv_source=csv_source, config=forecast_cfg)
    except Exception as exc:  # pragma: no cover - bubbled to client
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "freq": result.freq,
        "season_length": result.season_length,
        "leaderboard": result.leaderboard.to_dict(orient="records"),
        "holdout_leaderboard": result.holdout_leaderboard.to_dict(orient="records"),
        "forecasts": result.forecasts.to_dict(orient="records"),
        "holdout_forecasts": result.holdout_forecasts.to_dict(orient="records"),
        "backtests": result.backtests.to_dict(orient="records"),
        "actuals": result.actuals.to_dict(orient="records"),
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
