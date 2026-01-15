'use client';

import { forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 font-medium rounded-full transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'bg-mtu-gray-100 text-mtu-gray-700 dark:bg-mtu-navy-800 dark:text-mtu-gray-300',
        primary: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-400',
        secondary: 'bg-mtu-navy-100 text-mtu-navy-700 dark:bg-mtu-navy-800 dark:text-mtu-navy-300',
        success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        error: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        outline: 'bg-transparent border border-current text-mtu-gray-600 dark:text-mtu-gray-400',
        glass: 'backdrop-blur-md bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10 text-mtu-navy-700 dark:text-white',
      },
      size: {
        xs: 'px-1.5 py-0.5 text-[10px]',
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-sm',
        lg: 'px-3 py-1.5 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  }
);

const dotColors = {
  default: 'bg-mtu-gray-500',
  primary: 'bg-mtu-turquoise-500',
  secondary: 'bg-mtu-navy-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
  info: 'bg-blue-500',
  outline: 'bg-current',
  glass: 'bg-mtu-turquoise-500',
};

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  children?: React.ReactNode;
  dot?: boolean;
  dotPulse?: boolean;
  removable?: boolean;
  onRemove?: () => void;
  animated?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      children,
      variant = 'default',
      size = 'sm',
      dot = false,
      dotPulse = false,
      removable = false,
      onRemove,
      animated = true,
      className,
      id,
      'aria-label': ariaLabel,
    },
    ref
  ) => {
    const badgeContent = (
      <>
        {dot && (
          <motion.span
            className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant || 'default'])}
            animate={dotPulse ? { scale: [1, 1.3, 1], opacity: [1, 0.7, 1] } : undefined}
            transition={dotPulse ? { repeat: Infinity, duration: 1.5, ease: 'easeInOut' } : undefined}
          />
        )}

        {children}

        {removable && (
          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove?.();
            }}
            aria-label="Kaldır"
            className="ml-0.5 -mr-1 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
              <path
                d="M3 3l6 6M9 3L3 9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.button>
        )}
      </>
    );

    if (animated) {
      return (
        <motion.span
          ref={ref}
          id={id}
          aria-label={ariaLabel}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          whileHover={{ scale: 1.02 }}
          className={cn(badgeVariants({ variant, size }), className)}
        >
          {badgeContent}
        </motion.span>
      );
    }

    return (
      <span
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        className={cn(badgeVariants({ variant, size }), className)}
      >
        {badgeContent}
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
  size?: BadgeProps['size'];
  animated?: boolean;
  className?: string;
}

export function BadgeCount({
  count,
  max = 99,
  showZero = false,
  variant = 'error',
  size = 'xs',
  animated = true,
  className,
}: BadgeCountProps) {
  if (count === 0 && !showZero) return null;

  const displayCount = count > max ? `${max}+` : count;

  return (
    <AnimatePresence mode="wait">
      <Badge
        key={displayCount}
        variant={variant}
        size={size}
        animated={animated}
        className={cn('min-w-[18px] h-[18px] flex items-center justify-center p-0', className)}
      >
        <motion.span
          key={displayCount}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 10, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        >
          {displayCount}
        </motion.span>
      </Badge>
    </AnimatePresence>
  );
}

// Badge Group - Multiple badges together
export interface BadgeGroupProps {
  children: React.ReactNode;
  max?: number;
  className?: string;
}

export function BadgeGroup({ children, max, className }: BadgeGroupProps) {
  const badges = Array.isArray(children) ? children : [children];
  const visibleBadges = max ? badges.slice(0, max) : badges;
  const hiddenCount = max ? badges.length - max : 0;

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      <AnimatePresence mode="popLayout">
        {visibleBadges.map((badge, index) => (
          <motion.div
            key={index}
            layout
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          >
            {badge}
          </motion.div>
        ))}
        {hiddenCount > 0 && (
          <Badge variant="default" size="sm">
            +{hiddenCount}
          </Badge>
        )}
      </AnimatePresence>
    </div>
  );
}

export { badgeVariants };
