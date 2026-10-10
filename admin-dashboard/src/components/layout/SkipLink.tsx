import React from 'react';

export interface SkipLinkProps {
  targetId?: string;
  label?: string;
}

export const SkipLink: React.FC<SkipLinkProps> = ({
  targetId = 'main-content',
  label = 'Skip to main content',
}) => {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-black focus:text-white dark:focus:bg-white dark:focus:text-black focus:font-mono focus:text-xs focus:font-medium focus:tracking-wider focus:uppercase focus:rounded focus:border focus:border-zinc-300 dark:focus:border-zinc-700 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-50"
    >
      {label} [↵]
    </a>
  );
};
