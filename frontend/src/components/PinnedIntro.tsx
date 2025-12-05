'use client';

import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Pinned intro scene: background stays anchored, text/cards move upward.
 * Assumes it sits inside a sticky container that is h-screen; this component itself is h-full.
 */
const PinnedIntro = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollY } = useScroll();

  const [metrics, setMetrics] = useState({ start: 0, range: 2000 });

  useLayoutEffect(() => {
    const measure = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const start = window.scrollY + rect.top;
      const range = window.innerHeight * 2.3; // length of the scrub before releasing pin
      setMetrics({ start, range });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const rawProgress = useTransform(
    scrollY,
    [metrics.start, metrics.start + metrics.range],
    [0, 1],
    { clamp: true }
  );

  const smooth = useSpring(rawProgress, { stiffness: 80, damping: 18, mass: 0.7 });

  const bgScale = useTransform(smooth, [0, 1], [1, 1.08]);
  // Trigger immediately: early emergence of secondary narrative
  const heroOpacity = useTransform(smooth, [0, 0.28], [1, 0]);
  const heroY = useTransform(smooth, [0, 0.28], ['0%', '-46%']);
  const narrativeOpacity = useTransform(smooth, [0.08, 0.78], [0, 1]);
  const narrativeY = useTransform(smooth, [0.08, 0.78], ['38%', '-112%']);

  const haloScale = useTransform(smooth, [0, 1], [1, 2.0]);
  const haloRotate = useTransform(smooth, [0, 1], [0, 50]);
  const halo2Scale = useTransform(smooth, [0, 1], [0.7, 2.4]);
  const halo2Rotate = useTransform(smooth, [0, 1], [0, -60]);
  const halo3Scale = useTransform(smooth, [0, 1], [0.5, 1.9]);
  const halo3Rotate = useTransform(smooth, [0, 1], [0, 80]);
  const sweepRotate = useTransform(smooth, [0, 1], [0, 120]);
  const sweepOpacity = useTransform(smooth, [0, 1], [0.1, 0.22]);

  return (
    <div ref={ref} className="relative h-full overflow-hidden bg-ink-black">
      {/* Background graphic */}
      <motion.div
        style={{ scale: bgScale }}
        className="pointer-events-none absolute inset-[-10%] bg-[radial-gradient(circle_at_30%_20%,rgba(255,67,56,0.05),transparent_36%),radial-gradient(circle_at_80%_40%,rgba(244,241,232,0.05),transparent_30%),linear-gradient(135deg,rgba(3,4,5,0.97),rgba(0,0,0,0.99))]"
      />
      {/* Animated halos */}
      <motion.div
        style={{ scale: haloScale, rotate: haloRotate }}
        className="pointer-events-none absolute inset-[-24%] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,67,56,0.26),transparent_44%)] blur-[70px]"
      />
      <motion.div
        style={{ scale: halo2Scale, rotate: halo2Rotate }}
        className="pointer-events-none absolute inset-[-18%] rounded-full bg-[radial-gradient(circle_at_20%_60%,rgba(244,241,232,0.07),transparent_38%)] blur-[90px]"
      />
      <motion.div
        style={{ scale: haloScale, rotate: haloRotate }}
        className="pointer-events-none absolute left-[10%] top-[30%] h-32 w-32 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,67,56,0.26),transparent_58%)] blur-md opacity-70"
      />
      <motion.div
        style={{ scale: halo2Scale, rotate: halo2Rotate }}
        className="pointer-events-none absolute right-[15%] bottom-[20%] h-28 w-28 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(244,241,232,0.1),transparent_58%)] blur-md opacity-60"
      />
      <motion.div
        style={{ scale: halo3Scale, rotate: halo3Rotate }}
        className="pointer-events-none absolute left-[40%] bottom-[25%] h-20 w-20 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,67,56,0.22),transparent_58%)] blur-md opacity-52"
      />
      {/* Light sweep to add depth without moving the canvas */}
      <motion.div
        style={{ rotate: sweepRotate, opacity: sweepOpacity }}
        className="pointer-events-none absolute inset-[-30%] bg-[conic-gradient(from_180deg_at_50%_50%,rgba(244,241,232,0)_0deg,rgba(244,241,232,0.18)_90deg,rgba(255,67,56,0.14)_140deg,rgba(0,0,0,0.16)_220deg,rgba(244,241,232,0)_360deg)] blur-[150px]"
      />
      {/* Fine light beams for fidelity */}
      <motion.div
        style={{ opacity: sweepOpacity }}
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(244,241,232,0.04)_0%,rgba(255,67,56,0.08)_35%,rgba(0,0,0,0)_60%)] mix-blend-screen"
      />
      {/* Subtle noise layer to keep the dark field alive */}
      <div className="pointer-events-none absolute inset-0 mix-blend-screen opacity-12 [background-image:radial-gradient(rgba(244,241,232,0.025)_1px,transparent_0)] [background-size:130px_130px]" />

      {/* Grid overlay */}
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(244,241,232,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(244,241,232,0.05)_1px,transparent_1px)] bg-[size:80px_80px]" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-center px-6 md:px-12 lg:px-16">
        <div className="flex items-baseline justify-between">
          <motion.div style={{ y: heroY, opacity: heroOpacity }} className="space-y-3">
            <p className="text-xs uppercase tracking-[0.35em] text-neutral-light/70">Time-Series Forecasting</p>
            <h1 className="text-display font-bold leading-tight tracking-tight text-off-white">
              Nixtla Forecast<br />
              Studio
            </h1>
            <motion.p
              style={{ opacity: heroOpacity }}
              className="max-w-xl text-h6 text-neutral-light"
            >
              Run, compare, and visualize forecasts across classical, ML, and neural models on your own data or select samples.
            </motion.p>
          </motion.div>
        </div>

        {/* Secondary narrative float */}
        <motion.div
          style={{ y: narrativeY, opacity: narrativeOpacity }}
          className="absolute left-0 right-0 top-1/2 mx-auto w-full max-w-6xl space-y-6 px-4"
        >
          <div className="relative flex flex-col gap-10 overflow-hidden rounded-3xl border border-neutral-dark/60 bg-neutral-dark/30 p-10 md:p-12 backdrop-blur-xl">
            <div className="pointer-events-none absolute inset-[-22%] mix-blend-screen opacity-55 blur-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,67,56,0.28),transparent_50%),radial-gradient(circle_at_70%_80%,rgba(244,241,232,0.2),transparent_55%),conic-gradient(from_70deg_at_50%_50%,rgba(255,67,56,0.26),rgba(0,0,0,0)_70deg,rgba(244,241,232,0.16),rgba(0,0,0,0)_240deg)]" />
            <div className="pointer-events-none absolute inset-0 opacity-16 [background-image:radial-gradient(rgba(244,241,232,0.08)_1px,transparent_0)] [background-size:80px_80px]" />
            <div className="pointer-events-none absolute inset-0 opacity-18 mix-blend-overlay [background-image:linear-gradient(125deg,rgba(255,67,56,0.14)_0%,rgba(244,241,232,0.06)_45%,rgba(0,0,0,0)_70%)]" />
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.28em] text-neutral-light/70">A Structured Approach to Forecasting</p>
              <p className="text-h4 font-semibold text-off-white">Data → Models → Backtests → Insights</p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { title: 'Data In', text: 'Upload CSVs or pick curated samples; detect columns and metadata instantly.' },
                { title: 'Models', text: 'Classical, ML, and neural models in one pass; tweak lags, features, and families.' },
                { title: 'Backtests', text: 'Rolling CV with multiple windows; leaderboard metrics without leakage.' },
                { title: 'Insights', text: 'Unified chart overlays, toggles, and holdout vs backtest comparison.' },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-neutral-dark/50 bg-neutral-dark/35 p-5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]">
                  <p className="text-xs uppercase tracking-[0.2em] text-neutral-light/70">{item.title}</p>
                  <p className="mt-2 text-body text-off-white">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default PinnedIntro;
