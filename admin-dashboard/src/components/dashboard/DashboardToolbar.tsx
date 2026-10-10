import React from 'react';
import { RefreshCw, Clock, Sparkles, SlidersHorizontal } from 'lucide-react';
import type { DashboardToolbarProps, TimeRange } from '../../types/dashboard';

const TIME_RANGES: readonly TimeRange[] = ['24h', '7d', '30d', '90d', '1y'];

export const DashboardToolbar: React.FC<DashboardToolbarProps> = ({
  timeRange,
  onTimeRangeChange,
  isLoading,
  onToggleLoading,
  onRefresh,
  isRefreshing,
  lastUpdated,
}) => {
  return (
    <div className="clay-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Title & Live Status Indicator */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 border-1.5 border-black dark:border-white animate-pulse shadow-[1px_1px_0px_0px_currentColor]" aria-hidden="true" />
          <h1 className="text-lg sm:text-2xl font-black font-mono tracking-tight text-black dark:text-white">
            SYSTEM TELEMETRY
          </h1>
          <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white shadow-[1.5px_1.5px_0px_0px_currentColor]">
            PROD-US-EAST
          </span>
        </div>
        <div className="text-xs font-mono text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
          <span className="font-bold">Cluster v4.8</span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 stroke-[2.5]" /> Updated {lastUpdated}
          </span>
        </div>
      </div>

      {/* Interactive Controls & Simulator */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Chunky Clay Time Range Pill Control */}
        <div
          role="group"
          aria-label="Time range selector"
          className="clay-well flex items-center p-1 rounded-xl border-2 border-black dark:border-white"
        >
          {TIME_RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => onTimeRangeChange(range)}
              aria-pressed={timeRange === range}
              className={`px-3 py-1 text-xs font-mono font-bold rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer ${
                timeRange === range
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-[2px_2px_0px_0px_currentColor] translate-y-[-1px]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {range.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Simulate Loading State Button (Zero CLS live test) */}
        <button
          type="button"
          onClick={onToggleLoading}
          aria-pressed={isLoading}
          title="Toggle skeleton loading state to verify zero layout shift"
          className={`clay-btn flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono font-bold border-2 border-black dark:border-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer ${
            isLoading
              ? 'bg-black text-white dark:bg-white dark:text-black'
              : 'bg-white dark:bg-zinc-800 text-black dark:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 stroke-[2.5]" />
          <span>{isLoading ? 'Loading Skeletons...' : 'Simulate Loading'}</span>
        </button>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh telemetry data"
          className="clay-btn p-2 rounded-xl border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw
            className={`w-4 h-4 stroke-[2.5] ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
};
