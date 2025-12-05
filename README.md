# Nixtla Forecast Studio

Swiss-inspired, portfolio-grade UI (Next.js) on top of a FastAPI backend that runs Nixtla’s forecasting stack (StatsForecast, MLForecast, NeuralForecast). Upload a CSV or pick curated samples, configure models, and compare backtests vs holdout forecasts with rich visuals.

## Architecture
- **Frontend** (`frontend/`): Next.js (App Router) + TypeScript + Tailwind tokens + Framer Motion + Recharts. Single-page experience with a pinned hero/parallax intro and a modeling workspace (configurator + results).
- **Backend** (root + `forecast_app/`): FastAPI service that loads data, runs Nixtla models, performs rolling backtests, and returns tidy long-format results.
- **Nixtla engines**:
  - **StatsForecast**: AutoARIMA, AutoETS, SeasonalNaive, RandomWalkDrift.
  - **MLForecast**: tree/linear models with user-specified lags and date features.
  - **NeuralForecast**: NHITS, NBEATS, LSTM.
- **Pipeline**: `forecast_app/pipeline.py` orchestrates loading → train/holdout split → per-engine training/forecast → backtests → metrics (RMSE/MAE/MAPE/sMAPE) → unified outputs.

## How Nixtla packages fit together
- **statsforecast** handles the classical models (seasonality/AR terms inferred internally).
- **mlforecast** uses explicit lags/date features from the UI; great for feature-driven trees/linear models.
- **neuralforecast** consumes windowed sequences; no manual lags required.
- Backtests are run per engine, aggregated into a leaderboard; holdout forecasts are aligned to the tail of the series for a clean actuals-vs-forecast comparison.

## Run locally
Prereqs: Python 3.10+, Node 18+.

1) Install backend deps
```bash
pip install -r requirements.txt
```

2) Start the API (root)
```bash
uvicorn api:app --reload
# API at http://localhost:8000
```

3) Install frontend deps & run Next.js (frontend/)
```bash
cd frontend
npm install
npm run dev
# UI at http://localhost:3000
```

4) Use the app
- Pick a sample dataset or upload a CSV.
- Select date/target columns (auto-populated for samples).
- Choose models across stats/ML/neural, set horizon, holdout %, backtest windows, lags/date features.
- Run forecast → view leaderboard, holdout vs backtest metrics, and chart overlays with model toggles.

## Deploy
- **Backend**: deploy FastAPI (uvicorn/gunicorn) to your host of choice (e.g., Fly.io, Railway, Render, ECS). Set envs for any API host overrides (`NEXT_PUBLIC_API_URL` on frontend if needed).
- **Frontend**: build and host the Next.js app (Vercel/Netlify or your infra). Ensure it can reach the backend API URL.

## Endpoints (backend)
- `GET /health` – liveness check.
- `GET /sample-datasets` – metadata for curated samples.
- `GET /dataset/columns?name=...` – available columns for a sample.
- `GET /dataset/preview?name=...` – small preview of a sample.
- `POST /forecast` – JSON or multipart (file + `config` JSON string).
- `POST /config/save` / `GET /config/load` – reuse configs (default path: `forecast_config.json`).

## Notes
- Keep `node_modules/` out of git (size). `.gitignore` already covers it.
- `ml_lags` only affects MLForecast models; classical/neural handle lags internally.
- Holdout is aligned to the final `horizon` steps to avoid leakage and misaligned plots.***
