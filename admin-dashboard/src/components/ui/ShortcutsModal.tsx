import React, { useRef } from 'react';
import { X, Keyboard } from 'lucide-react';
import type { ShortcutsModalProps } from '../../types/dashboard';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface ShortcutGroup {
  category: string;
  items: Array<{ key: string; description: string }>;
}

const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  {
    category: 'Global Navigation',
    items: [
      { key: '⌘ + K  or  /', description: 'Open search and command palette' },
      { key: '⌘ + B  or  [', description: 'Toggle left sidebar (full / icon rail / drawer)' },
      { key: 'ESC', description: 'Close any active modal, drawer, or dropdown' },
      { key: '?', description: 'Display this keyboard shortcuts cheatsheet' },
    ],
  },
  {
    category: 'Accessibility & Flow',
    items: [
      { key: 'TAB', description: 'Navigate forward through interactive landmarks' },
      { key: 'SHIFT + TAB', description: 'Navigate backward through interactive landmarks' },
      { key: 'ENTER / SPACE', description: 'Activate focused button or link' },
      { key: '↑ / ↓', description: 'Navigate items inside menus and search palettes' },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const modalRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(modalRef, {
    isActive: isOpen,
    onEscape: onClose,
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 dark:bg-black/90 animate-fadeIn"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="w-full max-w-lg rounded-2xl border-3 border-black dark:border-white bg-white dark:bg-zinc-900 shadow-[8px_8px_0px_0px_#000] dark:shadow-[8px_8px_0px_0px_#fff] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-950">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-black dark:text-white stroke-[2.5]" />
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-black dark:text-white">
              Keyboard Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="clay-btn p-1.5 rounded-lg border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-black dark:text-zinc-300">
                {group.category}
              </h3>
              <div className="rounded-xl border-2 border-black dark:border-white divide-y-2 divide-black dark:divide-white overflow-hidden shadow-[3px_3px_0px_0px_#000] dark:shadow-[3px_3px_0px_0px_#fff]">
                {group.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between px-4 py-2.5 text-xs font-mono bg-white dark:bg-zinc-900"
                  >
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                      {item.description}
                    </span>
                    <kbd className="px-2 py-0.5 rounded-md border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white font-bold shadow-[1px_1px_0px_0px_currentColor]">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-950 text-right">
          <button
            type="button"
            onClick={onClose}
            className="clay-btn-solid px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white cursor-pointer"
          >
            Dismiss [ESC]
          </button>
        </div>
      </div>
    </div>
  );
};
