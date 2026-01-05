'use client';

import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'outline';
  size?: 'xs' | 'sm' | 'md';
  dot?: boolean;
  removable?: boolean;
  onRemove?: () => void;
}

const variantClasses = {
  default: 'bg-mtu-gray-100 text-mtu-gray-700 dark:bg-mtu-navy-800 dark:text-mtu-gray-300',
  primary: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-400',
  secondary: 'bg-mtu-navy-100 text-mtu-navy-700 dark:bg-mtu-navy-800 dark:text-mtu-navy-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  error: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  outline: 'bg-transparent border border-current text-mtu-gray-600 dark:text-mtu-gray-400',
};

const sizeClasses = {
  xs: 'px-1.5 py-0.5 text-[10px]',
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
};

const dotColors = {
  default: 'bg-mtu-gray-500',
  primary: 'bg-mtu-turquoise-500',
  secondary: 'bg-mtu-navy-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
  info: 'bg-blue-500',
  outline: 'bg-current',
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      children,
      variant = 'default',
      size = 'sm',
      dot = false,
      removable = false,
      onRemove,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium rounded-full',
          'transition-colors duration-150',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])} />
        )}

        {children}

        {removable && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Kaldır"
            className="ml-0.5 -mr-1 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
              <path
                d="M3 3l6 6M9 3L3 9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

// Badge with count (for notifications, etc.)
export interface BadgeCountProps {
  count: number;
  max?: number;
  showZero?: boolean;
  variant?: BadgeProps['variant'];
  className?: string;
}

export function BadgeCount({
  count,
  max = 99,
  showZero = false,
  variant = 'error',
  className,
}: BadgeCountProps) {
  if (count === 0 && !showZero) return null;

  const displayCount = count > max ? `${max}+` : count;

  return (
    <Badge
      variant={variant}
      size="xs"
      className={cn('min-w-[18px] h-[18px] flex items-center justify-center p-0', className)}
    >
      {displayCount}
    </Badge>
  );
}

