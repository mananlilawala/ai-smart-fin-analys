import React from 'react';
import { Sun, Moon } from 'lucide-react';

export interface ThemeToggleProps {
  isDarkMode: boolean;
  onToggle: () => void;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  isDarkMode,
  onToggle,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDarkMode ? 'Switch to light clay mode' : 'Switch to dark clay mode'}
      title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`clay-btn p-2 rounded-xl border-2 border-black dark:border-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer select-none ${className}`}
    >
      {isDarkMode ? (
        <Sun className="w-4 h-4 text-white stroke-[2.5]" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-black stroke-[2.5]" aria-hidden="true" />
      )}
    </button>
  );
};
