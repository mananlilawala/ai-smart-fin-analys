import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import type { StatCardProps } from '../../types/dashboard';

export const StatCard: React.FC<StatCardProps> = ({ data, className = '' }) => {
  const Icon = data.icon;
  const isUp = data.trend === 'up';
  const isDown = data.trend === 'down';

  return (
    <div
      className={`clay-card clay-card-hover rounded-2xl p-5 min-h-[176px] flex flex-col justify-between select-none ${className}`}
    >
      {/* Row 1: Title and Chunky Clay Icon Pad */}
      <div className="flex items-center justify-between gap-2 h-9">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 truncate">
          {data.title}
        </span>
        <div className="w-9 h-9 rounded-xl border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800/80 shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff] flex items-center justify-center flex-shrink-0 text-black dark:text-white">
          <Icon className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
        </div>
      </div>

      {/* Row 2: Big Numeric Value & Brutalist Trend Pill */}
      <div className="flex items-baseline justify-between gap-2 h-8 my-1">
        <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-black dark:text-white truncate">
          {data.value}
        </div>
        <div
          className="flex items-center gap-1 px-2.5 py-0.5 rounded-full border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white text-xs font-mono font-bold shadow-[1.5px_1.5px_0px_0px_currentColor] flex-shrink-0"
          title={`Change: ${data.changePercent > 0 ? '+' : ''}${data.changePercent}% ${data.period}`}
        >
          {isUp && <ArrowUpRight className="w-3.5 h-3.5 text-black dark:text-white stroke-[3]" />}
          {isDown && <ArrowDownRight className="w-3.5 h-3.5 text-black dark:text-white stroke-[3]" />}
          {!isUp && !isDown && <Minus className="w-3.5 h-3.5 text-zinc-500 stroke-[3]" />}
          <span>
            {data.changePercent > 0 ? '+' : ''}
            {data.changePercent}%
          </span>
        </div>
      </div>

      {/* Row 3: Meta Caption & Secondary Signal */}
      <div className="flex items-center justify-between text-xs font-mono text-zinc-600 dark:text-zinc-400 h-5 border-t-2 border-black/10 dark:border-white/15 pt-2">
        <span className="truncate">{data.period}</span>
        <span className="text-black dark:text-white font-bold flex-shrink-0">
          {data.secondaryMetric}
        </span>
      </div>
    </div>
  );
};
