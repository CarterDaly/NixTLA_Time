'use client';

import React, { useEffect, useMemo, useState } from 'react';

export type ForecastFormState = {
  sample_dataset: string;
  date_col: string;
  target_col: string;
  horizon: number;
  freq: string;
  season_length: number | '';
  fill_strategy: 'ffill' | 'bfill' | 'drop';
  unique_id: string;
  holdout_percent: number;
  model: {
    stats_models: string[];
    ml_models: string[];
    neural_models: string[];
    ml_lags: string;
    ml_date_features: string;
  };
  backtest: {
    n_windows: number;
    step_size: number | '';
  };
};

type SampleDataset = {
  name: string;
  freq?: string;
  season_length?: number;
  description?: string;
  recommended_horizon?: number;
};

type ConfiguratorProps = {
  formState: ForecastFormState;
  onFormChange: (updater: ForecastFormState | ((prev: ForecastFormState) => ForecastFormState)) => void;
  onForecast: () => void;
  onFileChange: (file: File | null) => void;
  onSaveConfig: () => void;
  onLoadConfig: () => void;
  columns: string[];
  onColumnsChange: (columns: string[]) => void;
  onPreviewData: (rows: { ds: string; y: number }[]) => void;
  isLoading: boolean;
  isSaving: boolean;
  statusMessage?: string | null;
};

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...props }, ref) => {
    return (
      <input
        className={`w-full rounded-md border border-neutral-dark bg-ink-black px-3 py-2 text-off-white placeholder:text-neutral-light/50 focus:border-signal-red focus:outline-none focus:ring-1 focus:ring-signal-red ${className}`}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <select
        className={`w-full rounded-md border border-neutral-dark bg-ink-black px-3 py-2 text-off-white focus:border-signal-red focus:outline-none focus:ring-1 focus:ring-signal-red ${className}`}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';

const Configurator = ({
  formState,
  onFormChange,
  onForecast,
  onFileChange,
  onSaveConfig,
  onLoadConfig,
  columns,
  onColumnsChange,
  onPreviewData,
  isLoading,
  isSaving,
  statusMessage,
}: ConfiguratorProps) => {
  const [sampleDatasets, setSampleDatasets] = useState<SampleDataset[]>([]);
  const [datasetError, setDatasetError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileRows, setFileRows] = useState<Record<string, string | number>[]>([]);
  const apiBase = useMemo(() => process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000', []);

  const defaultDateFeaturesForFreq = (freq: string) => {
    const f = (freq || '').toUpperCase();
    if (f.startsWith('H')) return 'hour,dayofweek,week,month';
    if (f.startsWith('D')) return 'dayofweek,week,month';
    if (f.startsWith('W')) return 'week,month,quarter';
    if (f.startsWith('M')) return 'month,quarter,year';
    if (f.startsWith('Q')) return 'quarter,year';
    return 'dayofweek,week,month';
  };

  useEffect(() => {
    const fetchSampleDatasets = async () => {
      try {
        const response = await fetch(`${apiBase}/sample-datasets`);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // API returns an object keyed by dataset name; normalize into an array.
        const mapped = Object.entries(data as Record<string, SampleDataset>).map(([name, meta]) => ({
          name,
          ...(meta || {}),
        }));
        setSampleDatasets(mapped);
      } catch (error) {
        console.error('Failed to fetch sample datasets:', error);
        setDatasetError('Sample datasets unavailable. You can still upload a CSV.');
        // Fallback to known seeds so the UI never feels empty.
        setSampleDatasets([
          { name: 'AirPassengers (Monthly, 1949-1960)', freq: 'MS', season_length: 12, recommended_horizon: 12 },
          { name: 'Energy Consumption (Daily, 2023)', freq: 'D', season_length: 7, recommended_horizon: 14 },
          { name: 'Retail Sales (Weekly, 2021-2023)', freq: 'W', season_length: 52, recommended_horizon: 8 },
        ]);
      }
    };

    fetchSampleDatasets();
  }, [apiBase]);

  useEffect(() => {
    if (isLoading) return;
    if (fileRows.length && columns.length) {
      const dateKey = formState.date_col;
      const targetKey = formState.target_col;
      const rows = fileRows
        .map((r) => ({
          ds: r[dateKey] as string,
          y: Number(r[targetKey]),
        }))
        .filter((r) => r.ds && !Number.isNaN(r.y));
      onPreviewData(rows);
    }
  }, [fileRows, columns, formState.date_col, formState.target_col, onPreviewData, isLoading]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onFormChange((prev) => ({
      ...prev,
      [name]:
        name === 'season_length'
          ? value === ''
            ? ''
            : Number(value)
        : name === 'horizon'
            ? Number(value)
          : name === 'holdout_percent'
            ? Number(value)
            : value,
      model:
        name === 'freq' && prev.model.ml_date_features === ''
          ? {
              ...prev.model,
              ml_date_features: defaultDateFeaturesForFreq(value),
            }
          : prev.model,
    }));
  };

  const handleBacktestChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onFormChange((prev) => ({
      ...prev,
      backtest: {
        ...prev.backtest,
        [name]: value === '' ? '' : Number(value),
      },
    }));
  };

  const handleModelToggle = (group: 'stats_models' | 'ml_models' | 'neural_models', value: string) => {
    onFormChange((prev) => {
      const existing = prev.model[group];
      const nextModels = existing.includes(value) ? existing.filter((m) => m !== value) : [...existing, value];
      return { ...prev, model: { ...prev.model, [group]: nextModels } };
    });
  };

  const handleModelTextChange = (name: 'ml_lags' | 'ml_date_features' | 'ml_max_horizon', value: string) => {
    onFormChange((prev) => ({
      ...prev,
      model: {
        ...prev.model,
        [name]: value,
      },
    }));
  };

  const handleDatasetSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (isLoading) return;
    const selected = sampleDatasets.find((d) => d.name === e.target.value);
    onFormChange((prev) => ({
      ...prev,
      sample_dataset: e.target.value,
      freq: selected?.freq || prev.freq,
      season_length: selected?.season_length ?? prev.season_length,
      horizon: selected?.recommended_horizon ?? prev.horizon,
      model: {
        ...prev.model,
        ml_date_features: prev.model.ml_date_features || defaultDateFeaturesForFreq(selected?.freq || prev.freq),
      },
    }));
    // Fetch column metadata for sample datasets to power dropdowns.
    if (selected) {
      fetch(`${apiBase}/dataset/columns?name=${encodeURIComponent(selected.name)}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.columns)) {
            const colNames = data.columns.map((c: any) => c.name);
            onColumnsChange(colNames);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch dataset columns', err);
          onColumnsChange(['ds', 'y']);
        });

      fetch(`${apiBase}/dataset/preview?name=${encodeURIComponent(selected.name)}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.rows)) {
            const rows = data.rows
              .map((r: any) => ({ ds: r.ds, y: typeof r.y === 'number' ? r.y : Number(r.y) }))
              .filter((r: any) => r.ds && !Number.isNaN(r.y));
            onPreviewData(rows);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch dataset preview', err);
          onPreviewData([]);
        });
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isLoading) return;
    const file = e.target.files?.[0];
    setFileName(file ? file.name : '');
    onFileChange(file || null);
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const [headerLine] = text.split(/\r?\n/);
        const parsed = headerLine?.split(',').map((c) => c.trim()).filter(Boolean) || [];
        if (parsed.length) {
          onColumnsChange(parsed);
        }
        const rows = text
          .split(/\r?\n/)
          .slice(1, 501)
          .map((line) => line.split(','))
          .filter((cells) => cells.length === parsed.length)
          .map((cells) =>
            parsed.reduce((acc: Record<string, string>, col, idx) => {
              acc[col] = cells[idx];
              return acc;
            }, {})
          );
        setFileRows(rows);
      };
      reader.readAsText(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onForecast();
  };

  return (
    <div className="rounded-lg border border-neutral-dark/50 bg-ink-black/50 p-6">
      <h3 className="text-h4 font-bold">Configuration</h3>
      <p className="mb-6 mt-2 text-neutral-light">
        Configure data, frequency, and a balanced set of classical, ML, and neural models.
      </p>

      <form className="space-y-7" onSubmit={handleSubmit}>
        {/* Data Source */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-off-white">Sample dataset</label>
          <Select name="sample_dataset" value={formState.sample_dataset} onChange={handleDatasetSelect}>
            <option value="">Select a sample dataset</option>
            {sampleDatasets.map((dataset) => (
              <option key={dataset.name} value={dataset.name}>
                {dataset.name}
              </option>
            ))}
          </Select>
          {datasetError ? (
            <p className="text-sm text-signal-red">{datasetError}</p>
          ) : (
            <p className="text-sm text-neutral-light/70">Prefills freq/seasonality where known.</p>
          )}
          <div className="text-center text-sm text-neutral-light/70">or</div>
          <div className="rounded-md border border-dashed border-neutral-dark px-3 py-2">
            <label className="flex cursor-pointer flex-col gap-1 text-sm text-neutral-light/80">
              <span className="font-medium text-off-white">Upload CSV</span>
              <input type="file" accept=".csv" onChange={handleFileInput} className="text-sm text-neutral-light/70" />
              {fileName && <span className="text-xs text-neutral-light/60">Selected: {fileName}</span>}
            </label>
          </div>
        </div>

        {/* Basic Parameters */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-off-white">Date Column</label>
            {columns.length ? (
              <Select name="date_col" value={formState.date_col} onChange={handleInputChange} className="mt-1">
                {columns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </Select>
            ) : (
              <Input name="date_col" value={formState.date_col} onChange={handleInputChange} className="mt-1" />
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-off-white">Target Column</label>
            {columns.length ? (
              <Select name="target_col" value={formState.target_col} onChange={handleInputChange} className="mt-1">
                {columns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </Select>
            ) : (
              <Input name="target_col" value={formState.target_col} onChange={handleInputChange} className="mt-1" />
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-off-white">Forecast Horizon</label>
            <Input name="horizon" type="number" min={1} value={formState.horizon} onChange={handleInputChange} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-off-white">Frequency</label>
            <Input
              name="freq"
              placeholder="e.g., D, W, MS"
              value={formState.freq}
              onChange={handleInputChange}
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-off-white">Season Length</label>
            <Input
              name="season_length"
              type="number"
              min={0}
              value={formState.season_length}
              onChange={handleInputChange}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-off-white">Fill Strategy</label>
            <Select name="fill_strategy" value={formState.fill_strategy} onChange={handleInputChange} className="mt-1">
              <option value="ffill">Forward fill (default)</option>
              <option value="bfill">Backward fill</option>
              <option value="drop">Drop missing</option>
            </Select>
          </div>
        </div>

        {/* Models */}
        <div className="space-y-4 rounded-md border border-neutral-dark/50 bg-neutral-dark/40 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-medium text-off-white">Models</h4>
            <p className="text-xs uppercase tracking-wide text-neutral-light/70">Classical · ML · Neural</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-neutral-light/60">StatsForecast</p>
              {['auto_arima', 'auto_ets', 'seasonal_naive', 'random_walk_drift'].map((model) => (
                <label key={model} className="flex items-center gap-2 text-sm text-neutral-light">
                  <input
                    type="checkbox"
                    checked={formState.model.stats_models.includes(model)}
                    onChange={() => handleModelToggle('stats_models', model)}
                  />
                  <span className="capitalize">{model.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-neutral-light/60">MLForecast</p>
              {['random_forest', 'linear'].map((model) => (
                <label key={model} className="flex items-center gap-2 text-sm text-neutral-light">
                  <input
                    type="checkbox"
                    checked={formState.model.ml_models.includes(model)}
                    onChange={() => handleModelToggle('ml_models', model)}
                  />
                  <span className="capitalize">{model.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-neutral-light/60">NeuralForecast</p>
              {['nhits', 'nbeats', 'lstm'].map((model) => (
                <label key={model} className="flex items-center gap-2 text-sm text-neutral-light">
                  <input
                    type="checkbox"
                    checked={formState.model.neural_models.includes(model)}
                    onChange={() => handleModelToggle('neural_models', model)}
                  />
                  <span className="uppercase">{model}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-sm font-medium text-off-white">ML Lags</label>
              <Input
                name="ml_lags"
                value={formState.model.ml_lags}
                onChange={(e) => handleModelTextChange('ml_lags', e.target.value)}
                placeholder="auto (e.g., 1,7,14,28)"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-off-white">Date Features</label>
              <Input
                name="ml_date_features"
                value={formState.model.ml_date_features}
                onChange={(e) => handleModelTextChange('ml_date_features', e.target.value)}
                placeholder="dayofweek,week,month"
                className="mt-1"
              />
            </div>
          </div>
        </div>

        {/* Backtesting */}
        <div className="space-y-3 rounded-md border border-neutral-dark/50 bg-neutral-dark/30 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-medium text-off-white">Backtesting</h4>
            <p className="text-xs uppercase tracking-wide text-neutral-light/70">Rolling windows</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-off-white">Number of Windows</label>
              <Input
                name="n_windows"
                type="number"
                min={1}
                value={formState.backtest.n_windows}
                onChange={handleBacktestChange}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-off-white">Step Size</label>
              <Input
                name="step_size"
                type="number"
                min={1}
                value={formState.backtest.step_size}
                onChange={handleBacktestChange}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-neutral-light/70">Defaults to horizon when empty.</p>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-off-white">Holdout Tail (% of series)</label>
            <Input
              name="holdout_percent"
              type="number"
              min={5}
              max={90}
              value={formState.holdout_percent}
              onChange={handleInputChange}
              className="mt-1"
            />
            <p className="mt-1 text-xs text-neutral-light/70">Used for final comparisons (defaults to 20%).</p>
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-md bg-signal-red py-3 font-semibold uppercase tracking-wide text-off-white transition hover:bg-signal-red/90 disabled:bg-signal-red/50"
          disabled={isLoading}
        >
          {isLoading ? 'Forecasting…' : 'Run Forecast'}
        </button>
      </form>
    </div>
  );
};

export default Configurator;
