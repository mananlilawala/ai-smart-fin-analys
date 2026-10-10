import React, { useRef } from 'react';
import { X } from 'lucide-react';
import type { MobileDrawerProps } from '../../types/dashboard';
import { NAVIGATION_SECTIONS } from '../../data/dashboardData';
import { NavSection } from '../navigation/NavSection';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  activeNavId,
  onSelectNav,
}) => {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap(drawerRef, {
    isActive: isOpen,
    onEscape: onClose,
    initialFocusRef: closeButtonRef,
    lockScroll: true,
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden animate-fadeIn" role="presentation">
      {/* Backdrop Overlay */}
      <div
        className="fixed inset-0 bg-black/80 dark:bg-black/90 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Drawer Container */}
      <div
        ref={drawerRef}
        id="mobile-sidebar-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation drawer"
        className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white dark:bg-zinc-950 border-r-3 border-black dark:border-white shadow-[8px_0px_0px_0px_#000] dark:shadow-[8px_0px_0px_0px_#fff] flex flex-col justify-between animate-slideInLeft"
      >
        <div>
          {/* Header & Brand */}
          <div className="flex items-center justify-between px-5 h-[68px] border-b-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900">
            <div className="flex items-center gap-3 font-mono">
              <div className="w-8 h-8 rounded-xl bg-black text-white dark:bg-white dark:text-black border-2 border-black dark:border-white flex items-center justify-center font-black text-sm shadow-[2px_2px_0px_0px_currentColor]">
                K
              </div>
              <div className="flex flex-col">
                <span className="font-black text-base tracking-tight text-black dark:text-white">
                  KRONOS
                </span>
                <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase tracking-wider">
                  Mobile Shell
                </span>
              </div>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close navigation drawer"
              className="clay-btn p-1.5 rounded-xl border-2 border-black dark:border-white text-black dark:text-white focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav aria-label="Mobile Navigation" className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-11rem)]">
            {NAVIGATION_SECTIONS.map((section) => (
              <NavSection
                key={section.id}
                section={section}
                activeId={activeNavId}
                isCollapsed={false}
                onItemClick={(id) => {
                  onSelectNav(id);
                  onClose();
                }}
              />
            ))}
          </nav>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t-2.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900">
          <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 space-y-1.5 font-bold">
            <div className="flex items-center justify-between">
              <span>SECURITY LEVEL</span>
              <span className="text-black dark:text-white">TIER-4 CLOUD</span>
            </div>
            <div className="text-[10px] text-zinc-500 font-normal">
              Press <kbd className="px-1.5 py-0.5 rounded border border-black dark:border-white bg-white dark:bg-zinc-800 text-black dark:text-white font-bold">ESC</kbd> to close drawer
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
