'use client';

import { motion } from 'framer-motion';

const narrativeSteps = [
  {
    title: 'Data In',
    description: 'Start with your own time-series data by uploading a CSV, or explore the app’s capabilities with one of our curated sample datasets.',
    Icon: () => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 15V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6l-4 4H8l-4-4z" />
        <path d="M12 7v12" />
        <path d="m15 16-3 3-3-3" />
      </svg>
    )
  },
  {
    title: 'Models',
    description: 'Select from a powerful suite of statistical, machine learning, and deep learning models from the Nixtla ecosystem.',
    Icon: () => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <path d="M9 3v18" />
        <path d="M15 3v18" />
        <path d="M3 9h18" />
        <path d="M3 15h18" />
      </svg>
    )
  },
  {
    title: 'Backtests',
    description: 'Rigorously evaluate model performance against historical data using cross-validation to find the most accurate forecaster.',
    Icon: () => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    )
  },
  {
    title: 'Insights',
    description: 'Visualize forecasts, compare models on the leaderboard, and gain actionable insights to inform your decisions.',
    Icon: () => (
       <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
    )
  }
];

const NarrativeItem = ({ step, index }: { step: typeof narrativeSteps[0], index: number }) => {
  const isEven = index % 2 === 0;

  return (
    <div
      className={`grid grid-cols-12 items-center gap-x-6 gap-y-8 py-16 md:py-24`}
    >
      <div className={`col-span-12 md:col-span-5 ${isEven ? 'md:order-1' : 'md:order-2'}`}>
        <div className="text-signal-red mb-4 flex items-center gap-3">
          <step.Icon />
          <span className="text-h6 font-semibold uppercase tracking-widest">0{index + 1}</span>
        </div>
        <h3 className="text-h3 font-bold text-off-white">{step.title}</h3>
        <p className="mt-4 text-body text-neutral-light">{step.description}</p>
      </div>
      <div className={`col-span-12 md:col-span-7 ${isEven ? 'md:order-2' : 'md:order-1'}`}>
        <div className="relative h-64 overflow-hidden rounded-2xl border border-neutral-dark/60 bg-gradient-to-br from-neutral-dark via-ink-black to-neutral-dark">
          {/* layered shapes */}
          <div className="absolute inset-0 opacity-30">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(244,241,232,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(244,241,232,0.04)_1px,transparent_1px)] bg-[size:32px_32px]" />
          </div>
          <div className="absolute inset-6 rounded-xl bg-[radial-gradient(circle_at_20%_30%,rgba(255,67,56,0.18),transparent_40%),radial-gradient(circle_at_80%_60%,rgba(244,241,232,0.12),transparent_40%)]" />

          {/* faux chart lines */}
          <svg className="relative z-10 h-full w-full" viewBox="0 0 100 64" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke="rgba(244,241,232,0.45)"
              strokeWidth="1"
              points="0,45 10,40 20,43 30,35 40,39 50,28 60,32 70,21 80,25 90,18 100,22"
              strokeDasharray="2 2"
            />
            <polyline
              fill="none"
              stroke="var(--color-signal-red)"
              strokeWidth="1.5"
              points="0,50 10,48 20,46 30,42 40,38 50,36 60,30 70,28 80,24 90,22 100,20"
            />
            <polyline
              fill="none"
              stroke="rgba(244,241,232,0.85)"
              strokeWidth="1.25"
              points="0,55 10,52 20,54 30,50 40,48 50,44 60,40 70,36 80,34 90,32 100,30"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

const Narrative = () => {
  return (
    <section className="w-full bg-ink-black px-4 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-h2 font-bold leading-tight">A Structured Approach to Forecasting</h2>
        <p className="mt-2 max-w-2xl text-h6 text-neutral-light">
          From raw data to actionable insights, the process is designed for clarity and power.
        </p>
        <div className="mt-16">
          {narrativeSteps.map((step, index) => (
            <NarrativeItem key={step.title} step={step} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Narrative;
