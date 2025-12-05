'use client';

import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type LeaderboardRow = {
  model: string;
  rmse: number;
  mae: number;
  mape: number;
  smape?: number;
};

type ForecastRow = {
  unique_id?: string;
  ds: string;
  model?: string | null;
  y_hat?: number | null;
  y?: number | null;
  origin?: string;
  engine?: string;
};

type ForecastResults = {
  leaderboard: LeaderboardRow[];
  holdout_leaderboard?: LeaderboardRow[];
  forecasts?: ForecastRow[];
  holdout_forecasts?: ForecastRow[];
  backtests?: ForecastRow[];
  actuals?: ForecastRow[];
  freq?: string;
};

type ResultsProps = {
  results: ForecastResults | null;
  isLoading: boolean;
  previewData?: { ds: string; y: number }[];
};

type RangeOption = string; // ids for step-based ranges
type LeaderboardView = 'backtest' | 'holdout';

type ChartPoint = {
  ds: string;
  actual?: number;
  [key: string]: string | number | undefined;
};

const modelPalette = [
  'var(--color-signal-red)',
  '#FF6B4A',
  '#FF9478',
  '#F4F1E8',
  '#D3CEC4',
  '#A9A29D',
  '#7A746E',
];

const pivotForecastData = (results: ForecastResults | null): { data: ChartPoint[]; models: string[] } => {
  const forecasts = results?.holdout_forecasts?.length ? results.holdout_forecasts : results?.forecasts ?? [];
  const backtests = results?.backtests ?? [];
  const actuals = results?.actuals ?? [];

  const models = Array.from(
    new Set(
      forecasts
        .map((row) => row.model)
        .filter((model): model is string => Boolean(model))
    )
  );

  const seriesMap: Record<string, ChartPoint> = {};
  const actualsMap = new Map<string, number>();

  // Collect actual values from backtests and any tidy frames that include y
  [...forecasts, ...backtests].forEach((row) => {
    if (row && typeof row.y === 'number') {
      actualsMap.set(row.ds, row.y);
    }
  });
  actuals.forEach((row) => {
    if (row && typeof row.y === 'number') {
      actualsMap.set(row.ds, row.y);
    }
  });

  forecasts.forEach((row) => {
    if (!row.ds || !row.model) return;
    if (!seriesMap[row.ds]) {
      seriesMap[row.ds] = { ds: row.ds };
    }
    seriesMap[row.ds][row.model] = row.y_hat ?? undefined;
  });

  actualsMap.forEach((value, ds) => {
    if (!seriesMap[ds]) {
      seriesMap[ds] = { ds };
    }
    seriesMap[ds].actual = value;
  });

  const data = Object.values(seriesMap).sort(
    (a, b) => new Date(a.ds).getTime() - new Date(b.ds).getTime()
  );

  return { data, models };
};

const buildRangeOptions = (freq: string | undefined, total: number): { id: RangeOption; label: string; count: number }[] => {
  const opts: { id: RangeOption; label: string; count: number }[] = [{ id: 'full', label: 'FULL', count: total }];
  if (total < 2) return opts;
  const add = (count: number, label: string) => {
    const c = Math.max(2, Math.min(total, count));
    if (c >= 2 && !opts.find((o) => o.count === c)) {
      opts.push({ id: `last-${c}`, label, count: c });
    }
  };
  const f = (freq || '').toUpperCase();
  if (f.startsWith('H')) {
    add(168, 'Last 168 pts'); // ~1 week hourly
    add(72, 'Last 72 pts');
    add(24, 'Last 24 pts');
  } else if (f.startsWith('D')) {
    add(365, 'Last 365 pts');
    add(180, 'Last 180 pts');
    add(90, 'Last 90 pts');
    add(30, 'Last 30 pts');
  } else if (f.startsWith('W')) {
    add(104, 'Last 104 pts'); // 2 years weekly
    add(52, 'Last 52 pts');
    add(26, 'Last 26 pts');
    add(12, 'Last 12 pts');
  } else if (f.startsWith('M')) {
    add(60, 'Last 60 pts'); // 5 years monthly
    add(36, 'Last 36 pts');
    add(24, 'Last 24 pts');
    add(12, 'Last 12 pts');
  } else if (f.startsWith('Q')) {
    add(16, 'Last 16 pts');
    add(12, 'Last 12 pts');
    add(8, 'Last 8 pts');
    add(4, 'Last 4 pts');
  } else {
    add(Math.floor(total * 0.75), 'Last 75%');
    add(Math.floor(total * 0.5), 'Last 50%');
    add(Math.floor(total * 0.25), 'Last 25%');
  }
  return opts;
};

const Results = ({ results, isLoading, previewData = [] }: ResultsProps) => {
  const reduceMotion = useReducedMotion();
  const [range, setRange] = useState<RangeOption>('full');
  const [leaderboardView, setLeaderboardView] = useState<LeaderboardView>('backtest');
  const { data: rawChartData, models } = useMemo(() => pivotForecastData(results), [results]);
  const [visibleModels, setVisibleModels] = useState<Record<string, boolean>>({});
  const rangeOptions = useMemo(
    () => buildRangeOptions(results?.freq, rawChartData.length),
    [results?.freq, rawChartData.length]
  );

  useEffect(() => {
    if (!models.length) return;
    setVisibleModels((prev) => {
      const next = { ...prev };
      models.forEach((m) => {
        if (next[m] === undefined) {
          next[m] = true;
        }
      });
      return next;
    });
  }, [models]);

  useEffect(() => {
    if (!rangeOptions.find((opt) => opt.id === range) && rangeOptions.length) {
      setRange(rangeOptions[0].id);
    }
  }, [rangeOptions, range]);

  const chartData = useMemo(() => {
    const selected = rangeOptions.find((opt) => opt.id === range);
    if (!selected || selected.id === 'full') return rawChartData;
    const take = Math.max(1, Math.min(rawChartData.length, selected.count));
    return rawChartData.slice(-take);
  }, [range, rawChartData, rangeOptions]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border border-neutral-dark/50 bg-ink-black/50 p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-off-white">Forecasting...</p>
          <p className="mt-1 text-neutral-light/70">Please wait while the models are running.</p>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="h-full rounded-lg border border-neutral-dark/50 bg-ink-black/50 p-6">
        <h3 className="text-h4 font-bold">Results</h3>
        <p className="mt-2 text-neutral-light">
          Forecasts and model evaluations will be displayed here once a forecast is run.
        </p>
        {previewData.length > 0 && (
          <div className="mt-6">
            <div className="flex items-baseline justify-between">
              <h4 className="text-base font-medium text-off-white">Data Preview</h4>
              <p className="text-caption uppercase tracking-wide text-neutral-light/70">Full series</p>
            </div>
            <div className="mt-3 h-64 w-full rounded-xl border border-neutral-dark/60 bg-gradient-to-br from-ink-black via-ink-black to-neutral-dark/40 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={previewData} margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
                  <CartesianGrid stroke="rgba(234, 232, 222, 0.12)" vertical={false} />
                  <XAxis
                    dataKey="ds"
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(234, 232, 222, 0.15)' }}
                    tick={{ fill: 'var(--color-neutral-light)', fontSize: 12 }}
                    minTickGap={16}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(234, 232, 222, 0.15)' }}
                    tick={{ fill: 'var(--color-neutral-light)', fontSize: 12 }}
                    width={72}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-ink-black)',
                      border: '1px solid var(--color-neutral-dark)',
                      borderRadius: 8,
                      color: 'var(--color-off-white)',
                      padding: '0.5rem 0.75rem',
                    }}
                    labelStyle={{ color: 'var(--color-neutral-light)', fontWeight: 600, textTransform: 'uppercase' }}
                    formatter={(value: number) => [value?.toFixed?.(2) ?? value, 'Actual']}
                  />
                  <Line
                    type="monotone"
                    dataKey="y"
                    stroke="var(--color-off-white)"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={!reduceMotion}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    );
  }

  const leaderboard = leaderboardView === 'holdout' && results.holdout_leaderboard?.length
    ? results.holdout_leaderboard
    : results.leaderboard;
  const hasChartData = chartData.length > 0;

  return (
    <div className="h-full rounded-lg border border-neutral-dark/50 bg-ink-black/50 p-6">
      <h3 className="text-h4 font-bold">Results</h3>

      {/* Leaderboard */}
      <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <h4 className="text-base font-medium text-off-white">Leaderboard</h4>
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide text-neutral-light/70">
              <span className="text-neutral-light/60">View:</span>
              <div className="flex gap-1 rounded-md border border-neutral-dark/60 bg-neutral-dark/40 px-1 py-1">
              {(['backtest', 'holdout'] as LeaderboardView[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setLeaderboardView(view)}
                  className={`rounded px-2 py-1 transition ${
                    leaderboardView === view ? 'bg-signal-red text-ink-black' : 'text-neutral-light hover:text-off-white'
                  }`}
                  disabled={view === 'holdout' && !results.holdout_leaderboard?.length}
                  title={view === 'holdout' ? 'Tail holdout metrics' : 'Rolling backtest metrics'}
                >
                  {view === 'holdout' ? 'Holdout' : 'Backtest'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 flow-root">
          <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
              <table className="min-w-full divide-y divide-neutral-dark">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold uppercase tracking-wide text-off-white sm:pl-0"
                    >
                      Model
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold uppercase tracking-wide text-off-white"
                    >
                      RMSE
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold uppercase tracking-wide text-off-white"
                    >
                      MAE
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold uppercase tracking-wide text-off-white"
                    >
                      MAPE
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-dark/50">
                  {leaderboard.map((row) => (
                    <tr key={row.model}>
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-off-white sm:pl-0">
                        {row.model}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-light">
                        {row.rmse.toFixed(4)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-light">
                        {row.mae.toFixed(4)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-light">
                        {Number.isFinite(row.mape) ? `${row.mape.toFixed(2)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between">
          <h4 className="text-base font-medium text-off-white">Forecast Chart</h4>
          <div className="flex items-center gap-3">
            <p className="text-caption uppercase tracking-wide text-neutral-light/70">Historical vs forecast</p>
            <div className="flex items-center gap-1 rounded-md border border-neutral-dark/60 bg-neutral-dark/40 px-2 py-1 text-xs">
              {rangeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`rounded px-2 py-1 transition ${
                    range === opt.id ? 'bg-signal-red text-ink-black' : 'text-neutral-light hover:text-off-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3 h-96 w-full rounded-xl border border-neutral-dark/60 bg-gradient-to-br from-ink-black via-ink-black to-neutral-dark/40 p-4">
          {hasChartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="rgba(234, 232, 222, 0.12)" vertical={false} />
                <XAxis
                  dataKey="ds"
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(234, 232, 222, 0.15)' }}
                  tick={{ fill: 'var(--color-neutral-light)', fontSize: 12 }}
                  minTickGap={16}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(234, 232, 222, 0.15)' }}
                  tick={{ fill: 'var(--color-neutral-light)', fontSize: 12 }}
                  width={72}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-ink-black)',
                    border: '1px solid var(--color-neutral-dark)',
                    borderRadius: 8,
                    color: 'var(--color-off-white)',
                    padding: '0.5rem 0.75rem',
                  }}
                  labelStyle={{ color: 'var(--color-neutral-light)', fontWeight: 600, textTransform: 'uppercase' }}
                  formatter={(value: number, name: string) => {
                    if (name === 'actual') {
                      return [value?.toFixed?.(2) ?? value, 'Actual'];
                    }
                    return [value?.toFixed?.(2) ?? value, name];
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: 8 }}
                  iconType="plainline"
                  formatter={(value) => <span className="text-neutral-light">{value}</span>}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="var(--color-off-white)"
                  strokeWidth={2.25}
                  dot={false}
                  isAnimationActive={!reduceMotion}
                  animationDuration={700}
                  animationEasing="ease-in-out"
                  activeDot={{ r: 5, strokeWidth: 0 }}
                  name="Actual"
                />
                {models.map((model, index) => (
                  <Line
                    key={model}
                    type="monotone"
                    dataKey={model}
                    stroke={modelPalette[index % modelPalette.length]}
                    strokeWidth={2.25}
                    dot={false}
                    isAnimationActive={!reduceMotion}
                    animationDuration={600}
                    animationEasing="ease-in-out"
                    strokeDasharray={index % 2 === 1 ? '6 5' : undefined}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                    name={model}
                    hide={!(visibleModels[model] ?? true)}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-neutral-dark/60 bg-neutral-dark/40 text-neutral-light/70">
              <p>Run a forecast to see historical + model overlays.</p>
            </div>
          )}
        </div>
        {models.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-neutral-dark/60 bg-neutral-dark/40 px-3 py-2 text-xs">
            <span className="text-neutral-light/60">Toggle lines:</span>
            {models.map((model, idx) => (
              <button
                key={model}
                type="button"
                onClick={() =>
                  setVisibleModels((prev) => ({ ...prev, [model]: !(prev[model] ?? true) }))
                }
                className={`rounded-full px-3 py-1 transition ${
                  visibleModels[model] ?? true
                    ? 'bg-ink-black text-off-white border border-neutral-dark/80'
                    : 'bg-neutral-dark/60 text-neutral-light/70 border border-neutral-dark/70'
                }`}
                style={{ borderColor: modelPalette[idx % modelPalette.length] }}
              >
                {model}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Results;
