from __future__ import annotations

from typing import List


def default_date_features(freq: str) -> List[str]:
    """
    Provide sensible date features for MLForecast depending on frequency.

    Follows MLForecast's built-in feature names.
    """
    freq = freq.upper()
    if freq.startswith("H"):
        return ["hour", "dayofweek", "day", "month"]
    if freq.startswith("D"):
        return ["dayofweek", "week", "month"]
    if freq.startswith("W"):
        return ["week", "month"]
    if freq.startswith("M"):
        return ["month", "quarter", "year"]
    return ["dayofweek", "week", "month"]
