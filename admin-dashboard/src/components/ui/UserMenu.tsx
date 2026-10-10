import React, { useRef, useEffect, useState } from 'react';
import { User, Key, Keyboard, LogOut, ChevronDown } from 'lucide-react';
import type { UserMenuProps } from '../../types/dashboard';

export const UserMenu: React.FC<UserMenuProps> = ({
  user,
  isOpen,
  onToggle,
  onClose,
  onOpenShortcuts,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onToggle();
        setFocusedIndex(0);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev < 3 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : 3));
    }
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      {/* Clay-Brutalist Avatar Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={onToggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`User profile menu for ${user.name}`}
        className="clay-btn flex items-center gap-2 p-1.5 rounded-xl border-2 border-black dark:border-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none select-none cursor-pointer"
      >
        <div className="w-7 h-7 rounded-lg bg-black text-white dark:bg-white dark:text-black border-1.5 border-black dark:border-white flex items-center justify-center font-mono text-xs font-bold shadow-[1px_1px_0px_0px_currentColor]">
          {user.initials}
        </div>
        <div className="hidden sm:flex flex-col text-left pr-1">
          <span className="text-xs font-bold text-black dark:text-white leading-tight font-mono">
            {user.name}
          </span>
          <span className="text-[9px] font-mono font-semibold text-zinc-500 dark:text-zinc-400 uppercase leading-tight">
            {user.tier}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-black dark:text-white stroke-[2.5] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Popover Dropdown Menu Slab */}
      {isOpen && (
        <div
          role="menu"
          aria-label="User actions"
          className="absolute right-0 mt-2.5 w-64 rounded-2xl border-3 border-black dark:border-white bg-white dark:bg-zinc-900 shadow-[6px_6px_0px_0px_#000] dark:shadow-[6px_6px_0px_0px_#fff] z-50 py-2 animate-fadeIn"
        >
          {/* User Meta Header */}
          <div className="px-4 py-3 border-b-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-950">
            <div className="text-xs font-bold font-mono text-black dark:text-white">
              {user.name}
            </div>
            <div className="text-[10px] font-mono text-zinc-500 truncate">
              {user.email}
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase text-black dark:text-white">
              <span className="w-2 h-2 rounded-full bg-emerald-500 border border-black dark:border-white inline-block" aria-hidden="true" />
              <span>{user.role}</span>
            </div>
          </div>

          {/* Action Items */}
          <div className="py-1 px-1.5 space-y-1">
            <button
              type="button"
              role="menuitem"
              tabIndex={focusedIndex === 0 ? 0 : -1}
              onClick={onClose}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono font-medium text-black dark:text-white rounded-lg border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all text-left focus:border-black dark:focus:border-white focus:bg-zinc-100 dark:focus:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <User className="w-4 h-4 stroke-[2.5]" />
                <span>Account Profile</span>
              </div>
              <span className="text-[10px] font-bold opacity-60">⌘P</span>
            </button>

            <button
              type="button"
              role="menuitem"
              tabIndex={focusedIndex === 1 ? 0 : -1}
              onClick={onClose}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono font-medium text-black dark:text-white rounded-lg border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all text-left focus:border-black dark:focus:border-white focus:bg-zinc-100 dark:focus:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <Key className="w-4 h-4 stroke-[2.5]" />
                <span>API Credentials</span>
              </div>
              <span className="text-[10px] font-bold bg-zinc-200 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-black dark:border-white">
                Active
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              tabIndex={focusedIndex === 2 ? 0 : -1}
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono font-medium text-black dark:text-white rounded-lg border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all text-left focus:border-black dark:focus:border-white focus:bg-zinc-100 dark:focus:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 stroke-[2.5]" />
                <span>Hotkeys & Shortcuts</span>
              </div>
              <kbd className="text-[10px] font-bold px-1.5 py-0.2 rounded border border-black dark:border-white bg-zinc-100 dark:bg-zinc-800">
                ?
              </kbd>
            </button>
          </div>

          {/* Sign out */}
          <div className="border-t-2 border-black dark:border-white pt-1.5 px-1.5">
            <button
              type="button"
              role="menuitem"
              tabIndex={focusedIndex === 3 ? 0 : -1}
              onClick={onClose}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono font-bold text-white bg-black dark:text-black dark:bg-white rounded-lg border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_currentColor] hover:opacity-90 transition-opacity text-left"
            >
              <LogOut className="w-4 h-4 stroke-[2.5]" />
              <span>Terminate Session</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
