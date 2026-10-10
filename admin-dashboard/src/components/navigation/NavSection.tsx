import React from 'react';
import type { NavSectionProps } from '../../types/navigation';
import { NavItem } from './NavItem';

export const NavSection: React.FC<NavSectionProps> = ({
  section,
  activeId,
  isCollapsed,
  onItemClick,
}) => {
  return (
    <div className="space-y-1.5">
      {isCollapsed ? (
        <div className="w-8 h-0.5 bg-black dark:bg-white mx-auto my-3 opacity-30" aria-hidden="true" />
      ) : (
        <div className="px-3.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          {section.title}
        </div>
      )}

      <ul className="space-y-1.5 list-none p-0 m-0" role="list">
        {section.items.map((item) => (
          <li key={item.id}>
            <NavItem
              item={item}
              isActive={activeId === item.id}
              isCollapsed={isCollapsed}
              onClick={onItemClick}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
