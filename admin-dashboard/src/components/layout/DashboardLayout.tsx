import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../../types/dashboard';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useTheme } from '../../hooks/useTheme';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { SkipLink } from './SkipLink';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileDrawer } from './MobileDrawer';
import { Footer } from './Footer';
import { SearchModal } from '../ui/SearchModal';
import { ShortcutsModal } from '../ui/ShortcutsModal';

export interface DashboardLayoutProps {
  children: React.ReactNode;
  user: UserProfile;
  activeNavId: string;
  onSelectNav: (id: string) => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  user,
  activeNavId,
  onSelectNav,
}) => {
  // Persist collapsed state in localStorage
  const [isCollapsed, setIsCollapsed] = useLocalStorage<boolean>('kronos_sidebar_collapsed', false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);

  const [theme, toggleTheme] = useTheme();
  const isDarkMode = theme === 'dark';

  // Check if viewport is below lg breakpoint
  const isLargeScreen = useMediaQuery('(min-width: 1024px)');

  // Global keyboard shortcuts
  useKeyboardShortcuts({
    onOpenSearch: () => setIsSearchOpen(true),
    onToggleSidebar: () => {
      if (window.innerWidth < 768) {
        setIsMobileDrawerOpen((prev) => !prev);
      } else {
        setIsCollapsed((prev) => !prev);
      }
    },
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onToggleTheme: toggleTheme,
    onEscape: () => {
      if (isSearchOpen) setIsSearchOpen(false);
      else if (isShortcutsOpen) setIsShortcutsOpen(false);
      else if (isMobileDrawerOpen) setIsMobileDrawerOpen(false);
    },
  });

  const handleToggleSidebar = () => {
    setIsCollapsed((prev) => !prev);
  };

  const handleToggleMobileDrawer = () => {
    setIsMobileDrawerOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col font-sans transition-colors duration-150">
      {/* 1. Accessible Skip Link Landmark */}
      <SkipLink targetId="main-content" />

      {/* 2. Main CSS Grid Shell */}
      <div className={`dashboard-grid-container ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Region 1: Desktop Collapsible Aside/Nav */}
        <Sidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleSidebar}
          activeNavId={activeNavId}
          onSelectNav={onSelectNav}
        />

        {/* Region 2: Sticky Top Header */}
        <Header
          isSidebarCollapsed={isCollapsed}
          isMobileDrawerOpen={isMobileDrawerOpen}
          onToggleSidebar={handleToggleSidebar}
          onToggleMobileDrawer={handleToggleMobileDrawer}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          user={user}
        />

        {/* Region 3: Main Content Area Landmark */}
        <main
          id="main-content"
          tabIndex={-1}
          className="area-main w-full min-w-0 px-3 sm:px-6 lg:px-8 py-6 space-y-6 focus:outline-none"
        >
          {children}
        </main>

        {/* Semantic Footer */}
        <Footer />
      </div>

      {/* Mobile Overlay Drawer with Focus Trap */}
      <MobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        activeNavId={activeNavId}
        onSelectNav={onSelectNav}
      />

      {/* Search & Command Palette Modal with Focus Trap */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectResult={(id) => {
          onSelectNav(id);
          setIsSearchOpen(false);
        }}
      />

      {/* Hotkey Cheatsheet Modal with Focus Trap */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
};
