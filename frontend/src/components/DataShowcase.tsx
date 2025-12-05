'use client';

import { useState } from 'react';
import Configurator, { ForecastFormState } from './Configurator';
import Results from './Results';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';
const CONFIG_PATH = 'forecast_config.json';

const defaultFormState: ForecastFormState = {
  sample_dataset: '',
  date_col: 'ds',
  target_col: 'y',
  horizon: 12,
  freq: '',
  season_length: '',
  fill_strategy: 'ffill',
  unique_id: 'series_1',
  holdout_percent: 20,
  model: {
    stats_models: ['auto_arima', 'auto_ets', 'seasonal_naive'],
    ml_models: ['random_forest'],
    neural_models: ['nhits'],
    ml_lags: '',
    ml_date_features: '',
  },
  backtest: {
    n_windows: 3,
    step_size: '',
  },
};

const parseNumberList = (input: string | number[] | undefined): number[] => {
  if (Array.isArray(input)) return input.map((v) => Number(v));
  if (!input) return [];
  return input
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => Number(v))
    .filter((v) => !Number.isNaN(v));
};

const parseStringList = (input: string | string[] | undefined): string[] => {
  if (Array.isArray(input)) return input;
  if (!input) return [];
  return input
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

const DataShowcase = () => {
  const [formState, setFormState] = useState<ForecastFormState>(defaultFormState);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>(['ds', 'y']);
  const [previewData, setPreviewData] = useState<{ ds: string; y: number }[]>([]);
  const [results, setResults] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleFormChange = (updater: ForecastFormState | ((prev: ForecastFormState) => ForecastFormState)) => {
    setFormState((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  };

const buildPayload = () => {
    const dateFeatures = parseStringList(formState.model.ml_date_features).length
      ? parseStringList(formState.model.ml_date_features)
      : undefined;
    return {
      sample_dataset: formState.sample_dataset || undefined,
      date_col: formState.date_col,
      target_col: formState.target_col,
      horizon: Number(formState.horizon),
      freq: formState.freq || undefined,
      season_length: formState.season_length === '' ? undefined : Number(formState.season_length),
      fill_strategy: formState.fill_strategy,
      holdout_fraction: formState.holdout_percent ? Number(formState.holdout_percent) / 100 : undefined,
      model: {
        stats_models: formState.model.stats_models,
        ml_models: formState.model.ml_models,
        neural_models: formState.model.neural_models,
        ml_lags: parseNumberList(formState.model.ml_lags),
        ml_date_features: dateFeatures,
      },
      backtest: {
        n_windows: Number(formState.backtest.n_windows),
        step_size:
          formState.backtest.step_size === '' ? undefined : Number(formState.backtest.step_size),
      },
    };
  };

  const handleForecast = async () => {
    setIsLoading(true);
    setStatusMessage(null);
    setResults(null);
    const payload = buildPayload();

    try {
      const response = uploadedFile
        ? await (() => {
            const formData = new FormData();
            formData.append('file', uploadedFile);
            formData.append('config', JSON.stringify(payload));
            return fetch(`${API_BASE}/forecast`, {
              method: 'POST',
              body: formData,
            });
          })()
        : await fetch(`${API_BASE}/forecast`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });

      if (!response.ok) {
        let detail = 'Unable to run forecast.';
        try {
          const errJson = await response.json();
          detail = errJson.detail || detail;
        } catch (e) {
          // ignore parse errors
        }
        setStatusMessage(detail);
      } else {
        const data = await response.json();
        setResults(data);
      }
    } catch (error) {
      console.error('Failed to fetch forecast:', error);
      setStatusMessage('Unable to run forecast. Check API availability and inputs.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    setIsSaving(true);
    setStatusMessage(null);
    const payload = buildPayload();
    try {
      const response = await fetch(`${API_BASE}/config/save?path=${encodeURIComponent(CONFIG_PATH)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Failed to save config');
      const data = await response.json();
      setStatusMessage(`Config saved to ${data.path}`);
    } catch (error) {
      console.error('Failed to save config:', error);
      setStatusMessage('Unable to save config. Is the API running?');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadConfig = async () => {
    setStatusMessage(null);
    try {
      const response = await fetch(
        `${API_BASE}/config/load?path=${encodeURIComponent(CONFIG_PATH)}`
      );
      if (!response.ok) throw new Error('Failed to load config');
      const data = await response.json();
      setFormState((prev) => {
        const model = data.model || {};
        const backtest = data.backtest || {};
        return {
          ...prev,
          sample_dataset: data.sample_dataset ?? prev.sample_dataset,
          date_col: data.date_col ?? prev.date_col,
          target_col: data.target_col ?? prev.target_col,
          horizon: data.horizon ?? prev.horizon,
          freq: data.freq ?? '',
          season_length: data.season_length ?? '',
          fill_strategy: data.fill_strategy ?? prev.fill_strategy,
          holdout_percent: data.holdout_fraction
            ? Math.round(Number(data.holdout_fraction) * 100)
            : prev.holdout_percent,
          model: {
            ...prev.model,
            ...model,
            ml_lags: Array.isArray(model.ml_lags)
              ? model.ml_lags.join(',')
              : model.ml_lags || prev.model.ml_lags,
            ml_date_features: Array.isArray(model.ml_date_features)
              ? model.ml_date_features.join(',')
              : model.ml_date_features || prev.model.ml_date_features,
          },
          backtest: {
            ...prev.backtest,
            ...backtest,
          },
        };
      });
      setStatusMessage('Config loaded.');
    } catch (error) {
      console.error('Failed to load config:', error);
      setStatusMessage('Unable to load config. Ensure the file exists.');
    }
  };

  const handleColumnsDetected = (cols: string[]) => {
    if (cols.length) {
      setColumns(cols);
      setFormState((prev) => ({
        ...prev,
        date_col: cols.includes(prev.date_col) ? prev.date_col : cols[0],
        target_col: cols.includes(prev.target_col) ? prev.target_col : cols.find((c) => c !== cols[0]) || cols[0],
      }));
    }
  };

  return (
    <section className="w-full bg-neutral-dark/50 px-4 py-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8">
          <Configurator
            formState={formState}
            onFormChange={handleFormChange}
            onForecast={handleForecast}
            onFileChange={setUploadedFile}
            onSaveConfig={handleSaveConfig}
            onLoadConfig={handleLoadConfig}
            columns={columns}
            onColumnsChange={handleColumnsDetected}
            onPreviewData={setPreviewData}
            isLoading={isLoading}
            isSaving={isSaving}
            statusMessage={statusMessage}
          />
          <Results results={results} isLoading={isLoading} previewData={previewData} />
        </div>
      </div>
    </section>
  );
};

export default DataShowcase;
