import React from 'react';
import type { NavItemProps } from '../../types/navigation';
import { Tooltip } from '../ui/Tooltip';

export const NavItem: React.FC<NavItemProps> = ({
  item,
  isActive,
  isCollapsed,
  onClick,
}) => {
  const Icon = item.icon;

  const content = (
    <a
      href={item.href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(item.id);
      }}
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? item.label : undefined}
      className={`group relative flex items-center gap-3 rounded-xl transition-all duration-100 text-xs font-mono select-none focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none ${
        isCollapsed ? 'justify-center p-2.5 w-11 h-11 mx-auto' : 'px-3.5 py-2.5 w-full justify-between'
      } ${
        isActive
          ? 'bg-black text-white dark:bg-white dark:text-black font-bold border-2 border-black dark:border-white shadow-[3px_3px_0px_0px_currentColor] translate-x-[-1px] translate-y-[-1px]'
          : 'text-zinc-700 dark:text-zinc-300 border-2 border-transparent hover:border-black dark:hover:border-white hover:bg-white dark:hover:bg-zinc-900 hover:text-black dark:hover:text-white hover:shadow-[2px_2px_0px_0px_currentColor]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon
          className={`w-4 h-4 flex-shrink-0 stroke-[2.5] transition-transform duration-150 ${
            isActive ? 'scale-110' : 'group-hover:scale-110'
          }`}
          aria-hidden="true"
        />
        {!isCollapsed && <span className="truncate tracking-tight font-bold">{item.label}</span>}
      </div>

      {!isCollapsed && (
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {item.badge && (
            <span
              className={`px-2 py-0.5 text-[9px] uppercase font-bold rounded-full border ${
                isActive
                  ? 'bg-white text-black dark:bg-black dark:text-white border-white dark:border-black'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white border-black dark:border-white shadow-[1px_1px_0px_0px_currentColor]'
              }`}
            >
              {item.badge}
            </span>
          )}
          {item.shortcut && (
            <kbd
              className={`hidden lg:inline-block px-1.5 text-[10px] font-mono font-bold ${
                isActive ? 'text-white dark:text-black' : 'text-zinc-500'
              }`}
            >
              {item.shortcut}
            </kbd>
          )}
        </div>
      )}
    </a>
  );

  if (isCollapsed) {
    return (
      <Tooltip content={item.label} position="right">
        {content}
      </Tooltip>
    );
  }

  return content;
};
