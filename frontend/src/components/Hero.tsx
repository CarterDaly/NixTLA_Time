'use client';

import { motion } from 'framer-motion';

const Hero = () => {
  return (
    <section className="relative grid min-h-screen w-full grid-cols-12 gap-x-4 overflow-hidden px-4 py-24 md:px-8">
      {/* Decorative line */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: '0%' }}
        transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="absolute bottom-0 left-4 top-0 w-px bg-neutral-dark"
      />

      <div className="col-span-12 col-start-1 flex flex-col justify-center md:col-span-8 md:col-start-2">
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
          className="text-display font-bold uppercase tracking-tighter text-off-white"
        >
          Nixtla
          <br />
          <span className="text-signal-red">Forecast</span> Studio
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.8 }}
          className="mt-4 max-w-lg text-h6 font-normal text-neutral-light"
        >
          A design-driven interface for advanced time-series analysis. Explore powerful forecasting models in a calm, focused environment.
        </motion.p>
      </div>

      {/* Animated abstract visualization of a time series */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, ease: 'easeInOut', delay: 1.2 }}
        className="absolute bottom-0 right-0 h-1/2 w-1/3"
      >
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <motion.polyline
            fill="none"
            stroke="var(--color-signal-red)"
            strokeWidth="0.5"
            points="0,80 20,60 40,70 60,50 80,60 100,40"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, ease: "easeInOut", delay: 1.5 }}
          />
           <motion.polyline
            fill="none"
            stroke="var(--color-neutral-dark)"
            strokeWidth="0.5"
            points="0,70 15,75 30,65 45,70 60,60 75,65 90,55 100,60"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, ease: "easeInOut", delay: 1.8 }}
          />
        </svg>
      </motion.div>
    </section>
  );
};

export default Hero;
