import React, { useState, useCallback } from 'react';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { DashboardToolbar } from './components/dashboard/DashboardToolbar';
import { StatsGrid } from './components/dashboard/StatsGrid';
import { TelemetryChartCard } from './components/dashboard/TelemetryChartCard';
import { ActivityTable } from './components/dashboard/ActivityTable';
import {
  CURRENT_USER,
  INITIAL_STATS_DATA,
  MOCK_ACTIVITY_ITEMS,
  MOCK_TELEMETRY_SERIES,
} from './data/dashboardData';
import type { TimeRange, StatCardData } from './types/dashboard';

export const App: React.FC = () => {
  const [activeNavId, setActiveNavId] = useState<string>('dashboard');
  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('Just now');
  const [statsData, setStatsData] = useState<readonly StatCardData[]>(INITIAL_STATS_DATA);

  // Toggle loading state to test zero layout shift
  const handleToggleLoading = useCallback(() => {
    setIsLoading((prev) => !prev);
  }, []);

  // Simulate refresh action
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setIsLoading(true);

    setTimeout(() => {
      setIsRefreshing(false);
      setIsLoading(false);
      setLastUpdated(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 600);
  }, []);

  const handleTimeRangeChange = useCallback((range: TimeRange) => {
    setTimeRange(range);
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      // Small simulated variation
      setStatsData((prev) =>
        prev.map((stat) => ({
          ...stat,
          period: `vs last ${range} window`,
        }))
      );
    }, 300);
  }, []);

  return (
    <DashboardLayout
      user={CURRENT_USER}
      activeNavId={activeNavId}
      onSelectNav={(id) => setActiveNavId(id)}
    >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Toolbar & Action Controls */}
        <DashboardToolbar
          timeRange={timeRange}
          onTimeRangeChange={handleTimeRangeChange}
          isLoading={isLoading}
          onToggleLoading={handleToggleLoading}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          lastUpdated={lastUpdated}
        />

        {/* Section 1: Responsive Stat Cards Grid (4 cols desktop, 2 tablet, 1 mobile) */}
        <StatsGrid stats={statsData} isLoading={isLoading} />

        {/* Section 2: Secondary Telemetry Charts & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TelemetryChartCard
            points={MOCK_TELEMETRY_SERIES}
            isLoading={isLoading}
          />
          <ActivityTable
            items={MOCK_ACTIVITY_ITEMS}
            isLoading={isLoading}
          />
        </div>

        {/* Informative Architectural Details Banner */}
        <div className="clay-card rounded-2xl p-5 text-xs font-mono flex flex-col md:flex-row md:items-center justify-between gap-3 text-zinc-700 dark:text-zinc-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-black dark:bg-white border border-black dark:border-white" />
            <span className="font-black text-black dark:text-white">
              CLAY-BRUTALIST SPECIFICATION:
            </span>
            <span>React 19 • Strict TS • Tailwind CSS • Clay Depth • Neo-Brutalist Stroke • 0 CLS</span>
          </div>
          <div className="flex items-center gap-3 font-bold">
            <span className="px-2 py-0.5 rounded-md border border-black dark:border-white bg-zinc-100 dark:bg-zinc-800">
              Viewport: 320px ↔ 1920px
            </span>
            <span>•</span>
            <span className="text-black dark:text-white">WCAG AAA Focus Managed</span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default App;
