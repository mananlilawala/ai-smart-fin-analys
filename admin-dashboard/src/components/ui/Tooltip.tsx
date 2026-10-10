import React, { useState } from 'react';

export interface TooltipProps {
  content: string;
  children: React.ReactElement;
  position?: 'right' | 'top' | 'bottom' | 'left';
  disabled?: boolean;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'right',
  disabled = false,
}) => {
  const [isVisible, setIsVisible] = useState<boolean>(false);

  if (disabled || !content) {
    return children;
  }

  let posClasses = '';
  switch (position) {
    case 'right':
      posClasses = 'left-full ml-3 top-1/2 -translate-y-1/2';
      break;
    case 'left':
      posClasses = 'right-full mr-3 top-1/2 -translate-y-1/2';
      break;
    case 'top':
      posClasses = 'bottom-full mb-2.5 left-1/2 -translate-x-1/2';
      break;
    case 'bottom':
      posClasses = 'top-full mt-2.5 left-1/2 -translate-x-1/2';
      break;
  }

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          role="tooltip"
          className={`absolute z-50 pointer-events-none whitespace-nowrap px-3 py-1 text-xs font-bold font-mono text-black dark:text-white bg-white dark:bg-zinc-900 border-2 border-black dark:border-white rounded-lg shadow-[3px_3px_0px_0px_#000] dark:shadow-[3px_3px_0px_0px_#fff] animate-fadeIn ${posClasses}`}
        >
          {content}
        </div>
      )}
    </div>
  );
};
