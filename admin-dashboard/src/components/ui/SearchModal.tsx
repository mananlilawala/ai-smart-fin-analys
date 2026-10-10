import React, { useState, useRef, useEffect } from 'react';
import { Search, X, CornerDownLeft, FileText, Activity, Sliders, Shield, Database } from 'lucide-react';
import type { SearchModalProps } from '../../types/dashboard';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface CommandOption {
  id: string;
  title: string;
  category: string;
  icon: React.ElementType;
  shortcut?: string;
}

const COMMAND_OPTIONS: readonly CommandOption[] = [
  { id: 'dashboard', title: 'System Overview Dashboard', category: 'Navigation', icon: Activity, shortcut: 'G D' },
  { id: 'analytics', title: 'Analytics & Yield Trends', category: 'Navigation', icon: FileText, shortcut: 'G A' },
  { id: 'transactions', title: 'Settlement Ledger History', category: 'Ledger', icon: Database, shortcut: 'G T' },
  { id: 'simulator', title: 'Run What-If Liquidity Simulator', category: 'Ops', icon: Sliders, shortcut: 'G S' },
  { id: 'audit', title: 'Run Security Compliance Audit', category: 'Security', icon: Shield, shortcut: 'G C' },
  { id: 'export-csv', title: 'Export Audit Log (JSON / CSV)', category: 'Actions', icon: FileText, shortcut: 'E L' },
  { id: 'flush-cache', title: 'Purge Edge Memory Cache', category: 'Actions', icon: Activity, shortcut: 'P C' },
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectResult,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useFocusTrap(modalRef, {
    isActive: isOpen,
    onEscape: onClose,
    initialFocusRef: inputRef,
  });

  const filteredCommands = COMMAND_OPTIONS.filter((cmd) =>
    cmd.title.toLowerCase().includes(query.toLowerCase()) ||
    cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
    } else if (e.key === 'Enter' && filteredCommands.length > 0) {
      e.preventDefault();
      const selected = filteredCommands[selectedIndex];
      if (selected) {
        onSelectResult?.(selected.id);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/80 dark:bg-black/90 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command search palette"
        className="w-full max-w-xl rounded-2xl border-3 border-black dark:border-white bg-white dark:bg-zinc-900 shadow-[8px_8px_0px_0px_#000] dark:shadow-[8px_8px_0px_0px_#fff] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-950">
          <Search className="w-5 h-5 text-black dark:text-white flex-shrink-0 stroke-[2.5]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search commands or telemetry ledger..."
            className="w-full bg-transparent text-sm font-mono font-medium text-black dark:text-white placeholder-zinc-500 focus:outline-none"
            aria-label="Search command input"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command search"
            className="clay-btn p-1.5 rounded-lg border-2 border-black dark:border-white text-black dark:text-white transition-colors focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-3 space-y-1.5" role="listbox">
          {filteredCommands.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono font-bold text-zinc-500">
              NO MATCHING COMMANDS FOUND FOR "{query}".
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectResult?.(cmd.id);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-mono cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-black text-white dark:bg-white dark:text-black font-bold border-2 border-black dark:border-white shadow-[3px_3px_0px_0px_currentColor] translate-x-[-1px] translate-y-[-1px]'
                      : 'text-zinc-800 dark:text-zinc-200 border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 flex-shrink-0 stroke-[2.5]" aria-hidden="true" />
                    <span className="truncate">{cmd.title}</span>
                    <span
                      className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-bold border ${
                        isSelected
                          ? 'border-white dark:border-black text-white dark:text-black'
                          : 'border-black dark:border-white text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {cmd.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 text-[10px]">
                    {cmd.shortcut && (
                      <kbd className="px-2 py-0.5 rounded-md border-1.5 border-current font-mono font-bold">
                        {cmd.shortcut}
                      </kbd>
                    )}
                    {isSelected && <CornerDownLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 border-t-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-950 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-black dark:border-white font-bold bg-white dark:bg-zinc-800 text-black dark:text-white">↑</kbd>{' '}
              <kbd className="px-1.5 py-0.5 rounded border border-black dark:border-white font-bold bg-white dark:bg-zinc-800 text-black dark:text-white">↓</kbd> navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-black dark:border-white font-bold bg-white dark:bg-zinc-800 text-black dark:text-white">↵</kbd> execute
            </span>
          </div>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-black dark:border-white font-bold bg-white dark:bg-zinc-800 text-black dark:text-white">ESC</kbd> dismiss
          </span>
        </div>
      </div>
    </div>
  );
};
