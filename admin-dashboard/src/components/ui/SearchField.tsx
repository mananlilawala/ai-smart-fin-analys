import React from 'react';
import { Search } from 'lucide-react';

export interface SearchFieldProps {
  onClick: () => void;
  className?: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({ onClick, className = '' }) => {
  return (
    <div role="search" className={`relative flex items-center ${className}`}>
      <button
        type="button"
        onClick={onClick}
        aria-label="Open search and command palette (Press Command/Ctrl + K or slash)"
        className="clay-btn w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border-2 border-black dark:border-white text-zinc-600 dark:text-zinc-300 text-xs font-mono font-medium focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer text-left select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Search className="w-4 h-4 flex-shrink-0 text-black dark:text-white stroke-[2.5]" aria-hidden="true" />
          <span className="truncate text-black dark:text-zinc-200">Search commands & ledger...</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <kbd className="px-2 py-0.5 rounded-md border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white font-mono font-bold text-[10px] shadow-[1px_1px_0px_0px_currentColor]">
            ⌘K
          </kbd>
        </div>
      </button>
    </div>
  );
};
