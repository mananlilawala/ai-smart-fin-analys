import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  Sliders,
  Target,
  Bot,
  Settings,
  ShieldCheck,
  Server,
  Activity,
  Zap,
  Users,
  DollarSign,
  Layers,
  Clock,
} from 'lucide-react';
import type { NavSectionType } from '../types/navigation';
import type { StatCardData, ActivityItem, TelemetryPoint, UserProfile } from '../types/dashboard';

export const NAVIGATION_SECTIONS: readonly NavSectionType[] = [
  {
    id: 'core',
    title: 'Core Telemetry',
    items: [
      {
        id: 'dashboard',
        label: 'System Overview',
        href: '#dashboard',
        icon: LayoutDashboard,
        badge: 'Live',
        shortcut: '1',
      },
      {
        id: 'analytics',
        label: 'Analytics & Trends',
        href: '#analytics',
        icon: BarChart3,
        shortcut: '2',
      },
      {
        id: 'transactions',
        label: 'Settlement Ledger',
        href: '#transactions',
        icon: Receipt,
        badge: '1.4k',
        shortcut: '3',
      },
      {
        id: 'clusters',
        label: 'Compute Fleet',
        href: '#clusters',
        icon: Server,
        shortcut: '4',
      },
    ],
  },
  {
    id: 'intelligence',
    title: 'Intelligence & Ops',
    items: [
      {
        id: 'simulator',
        label: 'What-If Simulation',
        href: '#simulator',
        icon: Sliders,
        shortcut: '5',
      },
      {
        id: 'goals',
        label: 'Fiscal Milestones',
        href: '#goals',
        icon: Target,
        shortcut: '6',
      },
      {
        id: 'ai-analyst',
        label: 'Neural Risk Model',
        href: '#ai-analyst',
        icon: Bot,
        badge: 'v4.2',
        shortcut: '7',
      },
      {
        id: 'security',
        label: 'Audit & Compliance',
        href: '#security',
        icon: ShieldCheck,
        shortcut: '8',
      },
    ],
  },
  {
    id: 'system',
    title: 'Preferences',
    items: [
      {
        id: 'settings',
        label: 'System Settings',
        href: '#settings',
        icon: Settings,
        shortcut: 'S',
      },
    ],
  },
];

export const INITIAL_STATS_DATA: readonly StatCardData[] = [
  {
    id: 'mrr',
    title: 'Net Settled Volume',
    value: '$4,289,140.00',
    previousValue: '$3,842,000.00',
    changePercent: 11.64,
    trend: 'up',
    period: 'vs last 30d window',
    icon: DollarSign,
    secondaryMetric: '99.98% clean rate',
    secondaryMetricLabel: 'settlement efficacy',
  },
  {
    id: 'fleet',
    title: 'Active Node Fleet',
    value: '1,428 / 1,440',
    previousValue: '1,410 / 1,440',
    changePercent: 1.28,
    trend: 'up',
    period: 'across 4 regions',
    icon: Layers,
    secondaryMetric: '12 cold reserve',
    secondaryMetricLabel: 'failover pool',
  },
  {
    id: 'latency',
    title: 'P99 Inference Latency',
    value: '18.42 ms',
    previousValue: '23.10 ms',
    changePercent: -20.25,
    trend: 'down', // downward latency is good!
    period: 'rolling 1h average',
    icon: Zap,
    secondaryMetric: '4.2 ms jitter',
    secondaryMetricLabel: 'variance threshold',
  },
  {
    id: 'throughput',
    title: 'Telemetry Throughput',
    value: '2.84M req/s',
    previousValue: '2.79M req/s',
    changePercent: 1.79,
    trend: 'up',
    period: 'peak concurrent load',
    icon: Activity,
    secondaryMetric: '0.0001% drop',
    secondaryMetricLabel: 'packet degradation',
  },
];

export const MOCK_ACTIVITY_ITEMS: readonly ActivityItem[] = [
  {
    id: 'act-001',
    title: 'Automated Tier-1 Liquidity Rebalance',
    category: 'Treasury Ops',
    timestamp: '2 mins ago',
    amount: '+$450,000.00',
    status: 'completed',
    actor: 'SYS:AutoRebalancer-East',
  },
  {
    id: 'act-002',
    title: 'Neural Weight Quantization Pass v4.2',
    category: 'AI Pipeline',
    timestamp: '14 mins ago',
    status: 'processing',
    actor: 'ENGINE:Quantizer-08',
  },
  {
    id: 'act-003',
    title: 'Unusual Egress Spike in EU-Central',
    category: 'Security Alert',
    timestamp: '42 mins ago',
    status: 'flagged',
    actor: 'SENTINEL:SecWatch',
  },
  {
    id: 'act-004',
    title: 'Cross-Border ISO20022 Batch Settle',
    category: 'Settlement',
    timestamp: '1 hour ago',
    amount: '+$1,280,450.90',
    status: 'completed',
    actor: 'GATEWAY:SWIFT-Direct',
  },
  {
    id: 'act-005',
    title: 'Multi-Region Snapshot Verification',
    category: 'Storage Fleet',
    timestamp: '3 hours ago',
    status: 'completed',
    actor: 'ARCHIVE:ColdVault-3',
  },
  {
    id: 'act-006',
    title: 'API Rate Limit Adjustment',
    category: 'Governance',
    timestamp: '5 hours ago',
    status: 'pending',
    actor: 'USER:m.lilawala@admin',
  },
];

export const MOCK_TELEMETRY_SERIES: readonly TelemetryPoint[] = [
  { time: '00:00', throughput: 1.82, latencyMs: 19.4, memoryMb: 4200, errorRate: 0.001 },
  { time: '04:00', throughput: 1.64, latencyMs: 18.2, memoryMb: 4150, errorRate: 0.000 },
  { time: '08:00', throughput: 2.35, latencyMs: 19.8, memoryMb: 4800, errorRate: 0.002 },
  { time: '12:00', throughput: 2.84, latencyMs: 18.4, memoryMb: 5120, errorRate: 0.001 },
  { time: '16:00', throughput: 2.71, latencyMs: 18.9, memoryMb: 5040, errorRate: 0.003 },
  { time: '20:00', throughput: 2.45, latencyMs: 18.1, memoryMb: 4620, errorRate: 0.001 },
];

export const CURRENT_USER: UserProfile = {
  name: 'Manan Lilawala',
  email: 'manan.lilawala@kronos.internal',
  role: 'Principal Systems Architect',
  initials: 'ML',
  tier: 'L6 SuperAdmin',
  status: 'active',
};
