import React, { useState } from 'react';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Keyboard,
} from 'lucide-react';
import type { HeaderProps } from '../../types/dashboard';
import { SearchField } from '../ui/SearchField';
import { ThemeToggle } from '../ui/ThemeToggle';
import { UserMenu } from '../ui/UserMenu';

export const Header: React.FC<HeaderProps> = ({
  isSidebarCollapsed,
  isMobileDrawerOpen,
  onToggleSidebar,
  onToggleMobileDrawer,
  onOpenSearch,
  onOpenShortcuts,
  isDarkMode,
  onToggleTheme,
  user,
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 w-full border-b-2.5 border-black dark:border-white bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xs area-header">
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 h-[68px]">
        {/* Left: Toggles & Brand Breadcrumbs */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          {/* Mobile Hamburger Toggle (Visible below MD <768px) */}
          <button
            type="button"
            onClick={onToggleMobileDrawer}
            aria-expanded={isMobileDrawerOpen}
            aria-controls="mobile-sidebar-drawer"
            aria-label={isMobileDrawerOpen ? 'Close mobile menu' : 'Open mobile menu'}
            className="clay-btn md:hidden p-2 rounded-xl border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer"
          >
            <Menu className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>

          {/* Desktop/Tablet Sidebar Collapse Toggle (Visible MD and above >=768px) */}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarCollapsed ? 'Expand sidebar [Hotkey: B or []' : 'Collapse sidebar [Hotkey: B or []'}
            title={isSidebarCollapsed ? 'Expand sidebar (Hotkey: [ or Cmd+B)' : 'Collapse sidebar (Hotkey: [ or Cmd+B)'}
            className="clay-btn hidden md:flex items-center justify-center p-2 rounded-xl border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            )}
          </button>

          {/* Mobile brand indicator */}
          <div className="flex md:hidden items-center gap-2 font-mono font-black text-sm tracking-tight text-black dark:text-white">
            <div className="w-7 h-7 rounded-lg bg-black text-white dark:bg-white dark:text-black border-1.5 border-black dark:border-white flex items-center justify-center font-bold text-xs shadow-[1.5px_1.5px_0px_0px_currentColor]">
              K
            </div>
            <span>KRONOS</span>
          </div>

          {/* Desktop Breadcrumb path */}
          <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-2 text-xs font-mono font-bold text-zinc-500">
            <span className="text-black dark:text-white px-2 py-0.5 rounded-md border border-black/20 dark:border-white/20 bg-zinc-100 dark:bg-zinc-900">
              ROOT
            </span>
            <span>/</span>
            <span className="text-black dark:text-white font-black">OPS_CORE</span>
            <span>/</span>
            <span className="text-zinc-500">TELEMETRY</span>
          </nav>
        </div>

        {/* Center: Search Field Landmark */}
        <div className="flex-1 max-w-xs sm:max-w-md mx-1 sm:mx-4 min-w-0">
          <SearchField onClick={onOpenSearch} />
        </div>

        {/* Right: Quick actions, Theme, Hotkeys, Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
          {/* Live System Status Indicator */}
          <div
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 text-xs font-mono font-bold text-black dark:text-white shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff]"
            title="Operational status: 100% SLA"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-black dark:border-white animate-pulse" aria-hidden="true" />
            <span>CORE:OK</span>
          </div>

          {/* Keyboard Shortcuts Trigger Button */}
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="View keyboard shortcuts cheatsheet (Press ?)"
            title="Keyboard shortcuts (?)"
            className="clay-btn hidden sm:flex p-2 rounded-xl border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer"
          >
            <Keyboard className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>

          {/* Theme Toggle (Monochrome Dark / Light) */}
          <ThemeToggle isDarkMode={isDarkMode} onToggle={onToggleTheme} />

          {/* User Menu Avatar */}
          <UserMenu
            user={user}
            isOpen={isUserMenuOpen}
            onToggle={() => setIsUserMenuOpen((prev) => !prev)}
            onClose={() => setIsUserMenuOpen(false)}
            onOpenShortcuts={onOpenShortcuts}
          />
        </div>
      </div>
    </header>
  );
};
