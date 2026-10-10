import type { LucideIcon } from 'lucide-react';

export interface NavItemType {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  shortcut?: string;
  ariaLabel?: string;
}

export interface NavSectionType {
  id: string;
  title: string;
  items: NavItemType[];
}

export interface NavItemProps {
  item: NavItemType;
  isActive: boolean;
  isCollapsed: boolean;
  onClick?: (id: string) => void;
}

export interface NavSectionProps {
  section: NavSectionType;
  activeId: string;
  isCollapsed: boolean;
  onItemClick?: (id: string) => void;
}
