import React from 'react';
import type { StatCardSkeletonProps } from '../../types/dashboard';

export const StatCardSkeleton: React.FC<StatCardSkeletonProps> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`clay-card rounded-2xl p-5 min-h-[176px] flex flex-col justify-between select-none ${className}`}
    >
      {/* Row 1: Title and Icon Skeletons */}
      <div className="flex items-center justify-between gap-2 h-9">
        <div className="w-28 h-4 rounded-md bg-zinc-300 dark:bg-zinc-800 animate-pulse border border-black/10 dark:border-white/10" />
        <div className="w-9 h-9 rounded-xl border-2 border-black dark:border-white bg-zinc-200 dark:bg-zinc-800 animate-pulse shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff] flex-shrink-0" />
      </div>

      {/* Row 2: Metric and Trend Skeletons */}
      <div className="flex items-baseline justify-between gap-2 h-8 my-1">
        <div className="w-40 h-8 rounded-lg bg-zinc-300 dark:bg-zinc-800 animate-pulse border border-black/10 dark:border-white/10" />
        <div className="w-16 h-6 rounded-full border-1.5 border-black dark:border-white bg-zinc-200 dark:bg-zinc-800 animate-pulse shadow-[1.5px_1.5px_0px_0px_currentColor] flex-shrink-0" />
      </div>

      {/* Row 3: Subtext Skeletons */}
      <div className="flex items-center justify-between h-5 border-t-2 border-black/10 dark:border-white/15 pt-2">
        <div className="w-24 h-3.5 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse" />
        <div className="w-24 h-3.5 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse flex-shrink-0" />
      </div>
    </div>
  );
};
