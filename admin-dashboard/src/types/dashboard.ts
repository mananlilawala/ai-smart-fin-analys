import type { LucideIcon } from 'lucide-react';

export type StatTrendDirection = 'up' | 'down' | 'neutral';

export interface StatCardData {
  id: string;
  title: string;
  value: string;
  previousValue: string;
  changePercent: number;
  trend: StatTrendDirection;
  period: string;
  icon: LucideIcon;
  secondaryMetric: string;
  secondaryMetricLabel: string;
}

export interface StatCardProps {
  data: StatCardData;
  className?: string;
}

export interface StatCardSkeletonProps {
  className?: string;
}

export interface StatsGridProps {
  stats: readonly StatCardData[];
  isLoading: boolean;
  className?: string;
}

export type ActivityStatus = 'completed' | 'pending' | 'flagged' | 'processing';

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  amount?: string;
  status: ActivityStatus;
  actor: string;
}

export interface TelemetryPoint {
  time: string;
  throughput: number;
  latencyMs: number;
  memoryMb: number;
  errorRate: number;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  initials: string;
  tier: string;
  status: 'active' | 'away' | 'offline';
}

export interface HeaderProps {
  isSidebarCollapsed: boolean;
  isMobileDrawerOpen: boolean;
  onToggleSidebar: () => void;
  onToggleMobileDrawer: () => void;
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  user: UserProfile;
}

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeNavId: string;
  onSelectNav: (id: string) => void;
}

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeNavId: string;
  onSelectNav: (id: string) => void;
}

export type TimeRange = '24h' | '7d' | '30d' | '90d' | '1y';

export interface DashboardToolbarProps {
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  isLoading: boolean;
  onToggleLoading: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdated: string;
}

export interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult?: (id: string) => void;
}

export interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface UserMenuProps {
  user: UserProfile;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenShortcuts: () => void;
}
