from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Dict, List, Optional


@dataclass
class ModelConfig:
    """Model selections and hyperparameters."""

    stats_models: List[str] = field(
        default_factory=lambda: ["auto_arima", "auto_ets", "seasonal_naive"]
    )
    ml_models: List[str] = field(default_factory=lambda: ["random_forest"])
    neural_models: List[str] = field(default_factory=lambda: ["nhits"])
    ml_lags: List[int] = field(default_factory=lambda: [1, 7, 14, 28])
    ml_date_features: List[str] = field(
        default_factory=lambda: ["dayofweek", "week", "month"]
    )
    ml_max_horizon: Optional[int] = None
    neural_kwargs: Dict[str, Dict] = field(default_factory=dict)


@dataclass
class BacktestConfig:
    """Cross-validation settings."""

    n_windows: int = 3
    step_size: Optional[int] = None


@dataclass
class ForecastConfig:
    """Top-level configuration controlling data, models, and evaluation."""

    date_col: str
    target_col: str
    horizon: int
    freq: Optional[str] = None
    season_length: Optional[int] = None
    unique_id: str = "series_1"
    fill_strategy: str = "ffill"  # options: ffill, bfill, drop
    holdout_fraction: Optional[float] = None  # e.g., 0.2 for 20%
    model: ModelConfig = field(default_factory=ModelConfig)
    backtest: BacktestConfig = field(default_factory=BacktestConfig)

    def to_dict(self) -> Dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, payload: Dict) -> "ForecastConfig":
        model_cfg = payload.get("model", {})
        backtest_cfg = payload.get("backtest", {})
        return cls(
            date_col=payload["date_col"],
            target_col=payload["target_col"],
            horizon=int(payload["horizon"]),
            freq=payload.get("freq"),
            season_length=payload.get("season_length"),
            unique_id=payload.get("unique_id", "series_1"),
            fill_strategy=payload.get("fill_strategy", "ffill"),
            holdout_fraction=payload.get("holdout_fraction"),
            model=ModelConfig(**model_cfg),
            backtest=BacktestConfig(**backtest_cfg),
        )


def save_config(config: ForecastConfig, path: str | Path) -> Path:
    """Persist configuration to JSON for reuse from the UI."""
    path = Path(path)
    path.write_text(json.dumps(config.to_dict(), indent=2))
    return path


def load_config(path: str | Path) -> ForecastConfig:
    """Load configuration from JSON."""
    path = Path(path)
    payload = json.loads(path.read_text())
    return ForecastConfig.from_dict(payload)
