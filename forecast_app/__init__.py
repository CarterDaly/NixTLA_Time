"""
Nixtla forecasting backend package.

This package exposes utilities for:
- loading and validating uploaded CSV time series
- feature engineering and preprocessing
- running StatsForecast, MLForecast, and NeuralForecast models
- evaluating forecasts and backtests
- saving/loading reusable model configurations

The modules are designed to be orchestrated by the FastAPI service in
``api.py`` and eventually by a Next.js frontend.
"""

__all__ = [
    "config",
    "data_loader",
    "preprocessing",
    "feature_engineering",
    "evaluation",
    "backtesting",
    "pipeline",
    "storage",
]
