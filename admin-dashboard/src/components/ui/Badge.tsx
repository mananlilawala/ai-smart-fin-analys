import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'solid' | 'outline' | 'subtle' | 'dot';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'subtle',
  size = 'sm',
  className = '',
}) => {
  const sizeClasses = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-3 py-1';

  let variantClasses = '';
  switch (variant) {
    case 'solid':
      variantClasses =
        'bg-black text-white dark:bg-white dark:text-black border-1.5 border-black dark:border-white shadow-[1.5px_1.5px_0px_0px_currentColor] font-bold';
      break;
    case 'outline':
      variantClasses =
        'border-2 border-black dark:border-white text-black dark:text-white bg-transparent font-bold shadow-[2px_2px_0px_0px_currentColor]';
      break;
    case 'dot':
      variantClasses =
        'border-1.5 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 text-black dark:text-white flex items-center gap-1.5 shadow-[1.5px_1.5px_0px_0px_currentColor]';
      break;
    case 'subtle':
    default:
      variantClasses =
        'bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white border-1.5 border-black dark:border-white font-medium shadow-[1.5px_1.5px_0px_0px_currentColor]';
      break;
  }

  return (
    <span
      className={`inline-flex items-center justify-center font-mono rounded-full tracking-wider uppercase select-none ${sizeClasses} ${variantClasses} ${className}`}
    >
      {variant === 'dot' && (
        <span className="w-2 h-2 rounded-full bg-black dark:bg-white animate-pulse" aria-hidden="true" />
      )}
      {children}
    </span>
  );
};
