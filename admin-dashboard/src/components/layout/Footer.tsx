import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t-2.5 border-black dark:border-white bg-white dark:bg-zinc-950 px-4 sm:px-8 py-4 text-xs font-mono text-zinc-600 dark:text-zinc-400 area-footer select-none">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-black dark:text-white font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 border border-black dark:border-white" aria-hidden="true" />
            <span>OPERATIONAL // ALL SYSTEMS NOMINAL</span>
          </div>
          <span>•</span>
          <span className="hidden md:inline font-bold">API: 18.4MS</span>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-zinc-500 font-bold">
          <span>
            PRESS <kbd className="px-1.5 py-0.5 rounded border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white shadow-[1px_1px_0px_0px_currentColor]">?</kbd> FOR HOTKEYS
          </span>
          <span>•</span>
          <span>KRONOS CLAY-BRUTAL OS © 2026</span>
        </div>
      </div>
    </footer>
  );
};
