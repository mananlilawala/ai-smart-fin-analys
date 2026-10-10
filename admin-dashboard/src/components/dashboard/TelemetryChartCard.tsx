import React from 'react';
import { Activity } from 'lucide-react';
import type { TelemetryPoint } from '../../types/dashboard';

export interface TelemetryChartCardProps {
  points: readonly TelemetryPoint[];
  isLoading?: boolean;
}

export const TelemetryChartCard: React.FC<TelemetryChartCardProps> = ({
  points,
  isLoading = false,
}) => {
  const width = 600;
  const height = 180;
  const padding = 30;

  const maxVal = 3.5;
  const minVal = 1.0;

  const getX = (index: number) =>
    padding + (index / (points.length - 1)) * (width - padding * 2);
  const getY = (val: number) =>
    height - padding - ((val - minVal) / (maxVal - minVal)) * (height - padding * 2);

  const pathD = points.reduce((acc, pt, idx) => {
    const x = getX(idx);
    const y = getY(pt.throughput);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  return (
    <div className="clay-card rounded-2xl p-5 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b-2 border-black/10 dark:border-white/15">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff]">
            <Activity className="w-4 h-4 text-black dark:text-white stroke-[2.5]" />
          </div>
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-black dark:text-white">
            Realtime Throughput Telemetry
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-1 rounded-full border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white shadow-[1.5px_1.5px_0px_0px_currentColor]">
          <span className="w-2 h-2 rounded-full bg-black dark:bg-white animate-pulse" />
          <span>2.84M pkts/s</span>
        </div>
      </div>

      {isLoading ? (
        <div className="h-44 w-full rounded-xl bg-zinc-200 dark:bg-zinc-800 animate-pulse my-4 border-2 border-black/10 dark:border-white/10" />
      ) : (
        <div className="w-full overflow-x-auto py-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-44 text-black dark:text-white overflow-visible"
            aria-label="Throughput graph over 24 hours"
          >
            {/* Minimalist horizontal grid lines */}
            {[1.5, 2.5, 3.5].map((level) => {
              const y = getY(level);
              return (
                <g key={level}>
                  <line
                    x1={padding}
                    y1={y}
                    x2={width - padding}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.2"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    className="font-mono font-bold fill-zinc-500 dark:fill-zinc-400"
                  >
                    {level}M
                  </text>
                </g>
              );
            })}

            {/* Bold Monochrome Stroke Path */}
            <path
              d={pathD}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Clay-Brutalist Data Nodes */}
            {points.map((pt, idx) => {
              const x = getX(idx);
              const y = getY(pt.throughput);
              return (
                <g key={pt.time} className="group">
                  <circle
                    cx={x}
                    cy={y}
                    r="5"
                    className="fill-white dark:fill-zinc-900 stroke-black dark:stroke-white stroke-[2.5]"
                  />
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="10"
                    className="font-mono font-bold fill-zinc-600 dark:fill-zinc-400"
                  >
                    {pt.time}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t-2 border-black/10 dark:border-white/15 text-xs font-mono text-zinc-600 dark:text-zinc-400">
        <span>Sampling interval: 100ms</span>
        <span className="text-black dark:text-white font-bold">
          Fleet Health: 99.998%
        </span>
      </div>
    </div>
  );
};
