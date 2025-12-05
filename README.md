# Nixtla Forecasting Backend

Production-style backend for uploading CSV time series, running Nixtla models (StatsForecast, MLForecast, NeuralForecast), and returning forecasts plus cross-validation metrics. The FastAPI service is front-end agnostic and ready for a Next.js UI.

## Architecture
- `forecast_app/data_loader.py` – CSV ingestion, datetime/target validation, frequency inference, gap filling.
- `forecast_app/preprocessing.py` – resampling utilities and train/test splits.
- `forecast_app/feature_engineering.py` – sensible date features for MLForecast by frequency.
- `forecast_app/models/` – thin wrappers around Nixtla libraries:
  - `stats_models.py` – AutoARIMA, AutoETS, SeasonalNaive, RandomWalkDrift.
  - `ml_models.py` – MLForecast with RandomForest (and Linear baseline).
  - `neural_models.py` – NeuralForecast with NHITS/NBEATS/LSTM.
- `forecast_app/backtesting.py` – converts wide Nixtla outputs to tidy long format.
- `forecast_app/evaluation.py` – RMSE/MAE/MAPE/sMAPE aggregation from CV results.
- `forecast_app/config.py` – dataclass configs, JSON save/load helpers.
- `forecast_app/pipeline.py` – orchestrates loading, training, forecasting, CV, and leaderboard assembly.
- `api.py` – FastAPI service exposing endpoints for uploads, configs, and forecasting.
- `sample_data.py` – ready-to-use demo datasets with metadata.

## Features
- Upload CSV or use built-in samples.
- Select date column, target column, forecast horizon, frequency, and season length.
- Models: 2+ StatsForecast, 1+ MLForecast, 1+ NeuralForecast (extensible).
- Rolling cross-validation across engines with RMSE/MAE/MAPE/sMAPE leaderboard.
- Configurable horizon/step size, lagged features, and reusable JSON configs.
- API returns tidy `forecasts` and `backtests` records ready for plotting (actual vs forecast, comparison charts).
- `ml_max_horizon` is currently unused with MLForecast 1.0.2 (the library no longer exposes that argument); you can omit it in UI payloads.

## Getting Started
1) Install dependencies (use a virtualenv):
```
pip install -r requirements.txt
```

2) Run the API:
```
uvicorn api:app --reload
```

3) Call the API (example with sample data):
```
curl -X POST "http://localhost:8000/forecast" \
  -H "Content-Type: application/json" \
  -d '{
    "date_col":"ds",
    "target_col":"y",
    "horizon":12,
    "sample_dataset":"AirPassengers (Monthly, 1949-1960)"
  }'
```
The response contains `leaderboard`, `forecasts`, and `backtests` arrays for your frontend to visualize.

4) Upload your own CSV:
```
curl -X POST "http://localhost:8000/forecast" \
  -F "file=@/path/to/series.csv" \
  -F 'config={
    "date_col":"timestamp",
    "target_col":"sales",
    "horizon":30,
    "freq":"D",
    "season_length":7
  }'
```
When sending a file, provide the request JSON as the `config` form field (stringified JSON). Without a file, send plain JSON and the `sample_dataset` name.
You can also save/load configs via `/config/save` and `/config/load`.

## Next.js Integration Notes
- `/forecast` accepts either JSON-only (with or without `sample_dataset`) or multipart (`file` + `config` string). `python-multipart` is already listed in requirements.
- Use multipart upload for user CSVs; fall back to JSON-only when reusing sample datasets or cached data.
- The API returns long-format records; pivot or group in the frontend for plots (e.g., group by `model` for forecast lines, join on `ds` with actuals).
- Backtest records include `origin`/`cutoff` when available, enabling rolling-window visualizations.

## Testing Ideas
- Unit-test data validation (`DataValidationError`) with malformed CSVs.
- Smoke-test pipeline on `sample_data` for daily/weekly/monthly frequencies.
- Add contract tests for the FastAPI endpoints with `TestClient`.

## Deployment
- Deploy the FastAPI app to your preferred host (Render, Fly, Railway, ECS, etc.) or as a Streamlit Cloud backend.
- Set `UVICORN_WORKERS`/`--workers` to leverage multi-core training for heavier datasets.
- Pin model selections/lag settings via JSON configs for reproducible runs.
