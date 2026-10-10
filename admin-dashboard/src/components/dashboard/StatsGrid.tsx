import React from 'react';
import type { StatsGridProps } from '../../types/dashboard';
import { StatCard } from './StatCard';
import { StatCardSkeleton } from './StatCardSkeleton';

export const StatsGrid: React.FC<StatsGridProps> = ({
  stats,
  isLoading,
  className = '',
}) => {
  return (
    <section aria-label="Key Performance Indicators" className={className}>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={`stat-skeleton-${index}`} />
            ))
          : stats.map((stat) => <StatCard key={stat.id} data={stat} />)}
      </div>
    </section>
  );
};
