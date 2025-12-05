'use client';

import React from 'react';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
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
    ({ className, children, ...props }, ref) => {
      return (
        <select
          className={`w-full rounded-md border border-neutral-dark bg-ink-black px-3 py-2 text-off-white placeholder:text-neutral-light/50 focus:border-signal-red focus:outline-none focus:ring-1 focus:ring-signal-red ${className}`}
          ref={ref}
          {...props}
        >
          {children}
        </select>
      );
    }
  );
Select.displayName = 'Select';


const DesignSystem = () => {
  return (
    <section className="w-full bg-ink-black px-4 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-h2 font-bold leading-tight">Design System</h2>
        <p className="mt-2 max-w-2xl text-h6 text-neutral-light">
          A consistent and purposeful visual language is the foundation of a clear user experience.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {/* Buttons */}
          <div className="space-y-4">
            <h3 className="text-h5 font-bold">Buttons</h3>
            <button className="w-full rounded-md bg-signal-red py-2 font-semibold text-off-white hover:bg-signal-red/90">
              Primary Action
            </button>
            <button className="w-full rounded-md border border-neutral-dark bg-ink-black py-2 font-semibold text-off-white hover:bg-neutral-dark">
              Secondary Action
            </button>
          </div>

          {/* Inputs */}
          <div className="space-y-4">
            <h3 className="text-h5 font-bold">Inputs</h3>
            <Input placeholder="Placeholder text" />
            <Select>
              <option>Select an option</option>
              <option>Option 2</option>
            </Select>
          </div>

          {/* Typography */}
          <div className="space-y-4">
            <h3 className="text-h5 font-bold">Typography</h3>
            <p className="text-display font-bold">Display</p>
            <p className="text-h1 font-bold">Heading 1</p>
            <p className="text-h3">Heading 3</p>
            <p className="text-body">Body copy</p>
            <p className="text-caption">Caption</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DesignSystem;
