import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SidebarProps } from '../../types/dashboard';
import { NAVIGATION_SECTIONS } from '../../data/dashboardData';
import { NavSection } from '../navigation/NavSection';

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  activeNavId,
  onSelectNav,
}) => {
  return (
    <aside
      aria-label="Sidebar Navigation"
      className={`hidden md:flex flex-col justify-between border-r-2.5 border-black dark:border-white bg-white dark:bg-zinc-950 transition-width duration-200 ease-out select-none area-sidebar h-screen sticky top-0 z-20 ${
        isCollapsed ? 'w-[76px]' : 'w-[264px]'
      }`}
    >
      {/* Top: Brand Header */}
      <div>
        <div
          className={`flex items-center h-[68px] border-b-2.5 border-black dark:border-white ${
            isCollapsed ? 'justify-center px-2' : 'px-5 justify-between'
          }`}
        >
          <a
            href="#dashboard"
            aria-label="KRONOS Home"
            className="flex items-center gap-3 font-mono text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white rounded-xl focus-visible:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black border-2 border-black dark:border-white flex items-center justify-center font-mono font-black text-base shadow-[2.5px_2.5px_0px_0px_currentColor] flex-shrink-0">
              K
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-black text-base tracking-tight leading-tight">
                  KRONOS
                </span>
                <span className="text-[10px] text-zinc-500 font-mono font-bold tracking-widest leading-tight">
                  OS // v4.8.2
                </span>
              </div>
            )}
          </a>
        </div>

        {/* Middle: Navigation Items */}
        <nav aria-label="Main Navigation" className="p-3.5 space-y-4 overflow-y-auto max-h-[calc(100vh-9.5rem)]">
          {NAVIGATION_SECTIONS.map((section) => (
            <NavSection
              key={section.id}
              section={section}
              activeId={activeNavId}
              isCollapsed={isCollapsed}
              onItemClick={onSelectNav}
            />
          ))}
        </nav>
      </div>

      {/* Bottom: Collapse Button & Mini System Health */}
      <div className="p-3.5 border-t-2.5 border-black dark:border-white bg-zinc-100/80 dark:bg-zinc-900/60">
        {!isCollapsed && (
          <div className="mb-3 px-3 py-2 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-zinc-950 text-[11px] font-mono font-bold text-black dark:text-white flex items-center justify-between shadow-[2px_2px_0px_0px_#000] dark:shadow-[2px_2px_0px_0px_#fff]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 border border-black dark:border-white" aria-hidden="true" />
              <span>TLS 1.3 / SECURE</span>
            </div>
            <span className="text-zinc-500 font-normal">0.00ms</span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`clay-btn flex items-center gap-2 w-full p-2.5 rounded-xl border-2 border-black dark:border-white text-xs font-mono font-bold text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!isCollapsed && <span>Collapse Sidebar</span>}
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          )}
        </button>
      </div>
    </aside>
  );
};
