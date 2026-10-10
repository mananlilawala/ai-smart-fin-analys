import React from 'react';
import { Database, CheckCircle2, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import type { ActivityItem, ActivityStatus } from '../../types/dashboard';

export interface ActivityTableProps {
  items: readonly ActivityItem[];
  isLoading?: boolean;
}

const renderStatusBadge = (status: ActivityStatus) => {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white text-[10px] font-mono font-bold uppercase shadow-[1.5px_1.5px_0px_0px_currentColor]">
          <CheckCircle2 className="w-3 h-3 stroke-[2.5]" />
          Done
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-1.5 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-[10px] font-mono font-bold uppercase shadow-[1.5px_1.5px_0px_0px_currentColor]">
          <Loader2 className="w-3 h-3 animate-spin stroke-[2.5]" />
          Active
        </span>
      );
    case 'flagged':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-2 border-black dark:border-white bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white text-[10px] font-mono font-extrabold uppercase shadow-[2px_2px_0px_0px_currentColor]">
          <AlertTriangle className="w-3 h-3 stroke-[2.5]" />
          Review
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-1.5 border-black dark:border-white text-zinc-500 dark:text-zinc-400 text-[10px] font-mono font-bold uppercase shadow-[1.5px_1.5px_0px_0px_currentColor]">
          <Clock className="w-3 h-3 stroke-[2.5]" />
          Queued
        </span>
      );
  }
};

export const ActivityTable: React.FC<ActivityTableProps> = ({
  items,
  isLoading = false,
}) => {
  return (
    <div className="clay-card rounded-2xl p-5 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b-2 border-black/10 dark:border-white/15">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff]">
            <Database className="w-4 h-4 text-black dark:text-white stroke-[2.5]" />
          </div>
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-black dark:text-white">
            Realtime Audit & Operations Ledger
          </h2>
        </div>
        <span className="text-xs font-mono font-bold text-zinc-500">
          Latest {items.length} records
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto my-2">
        <table className="w-full text-left text-xs font-mono border-collapse" role="table">
          <thead>
            <tr className="border-b-2 border-black dark:border-white text-black dark:text-white uppercase text-[10px] font-bold">
              <th scope="col" className="py-3 px-3">Event / Operation</th>
              <th scope="col" className="py-3 px-3">Origin Actor</th>
              <th scope="col" className="py-3 px-3">Status</th>
              <th scope="col" className="py-3 px-3 text-right">Settled Amount</th>
              <th scope="col" className="py-3 px-3 text-right">Elapsed</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-black/5 dark:divide-white/10">
            {isLoading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`act-skeleton-${index}`} className="h-11">
                    <td className="py-2.5 px-3">
                      <div className="h-4 w-48 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse border border-black/10 dark:border-white/10" />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="h-4 w-28 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse" />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="h-5 w-20 rounded-full bg-zinc-300 dark:bg-zinc-800 animate-pulse border border-black/10 dark:border-white/10" />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="h-4 w-20 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse ml-auto" />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="h-4 w-14 rounded bg-zinc-300 dark:bg-zinc-800 animate-pulse ml-auto" />
                    </td>
                  </tr>
                ))
              : items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors h-11"
                  >
                    <td className="py-3 px-3 font-bold text-black dark:text-white">
                      <div className="flex items-center gap-2">
                        <span>{item.title}</span>
                        <span className="text-[10px] text-zinc-500 font-medium">
                          [{item.category}]
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 font-medium">{item.actor}</td>
                    <td className="py-3 px-3">{renderStatusBadge(item.status)}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-black dark:text-white">
                      {item.amount || '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-zinc-500 font-medium">{item.timestamp}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t-2 border-black/10 dark:border-white/15 flex items-center justify-between text-xs font-mono text-zinc-600 dark:text-zinc-400">
        <span className="font-bold">ISO20022 Verified</span>
        <button
          type="button"
          className="text-black dark:text-white font-bold underline hover:opacity-80 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded px-1"
        >
          View Complete Audit Trail →
        </button>
      </div>
    </div>
  );
};
