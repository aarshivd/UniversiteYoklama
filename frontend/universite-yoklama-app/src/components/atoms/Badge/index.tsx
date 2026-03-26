'use client';


import { forwardRef } from 'react';
import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeScaleVariants, safeSpringTransition } from '@/utils/motion';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 font-medium rounded-full transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'bg-mtu-gray-100 text-mtu-gray-700 dark:bg-mtu-navy-800 dark:text-mtu-gray-300',
        primary: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-400',
        secondary: 'bg-mtu-navy-100 text-mtu-navy-700 dark:bg-mtu-navy-800 dark:text-mtu-navy-300',
        success: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-400',
        warning: 'bg-mtu-gold-100 text-mtu-gold-700 dark:bg-mtu-gold-900/30 dark:text-mtu-gold-400',
        error: 'bg-mtu-orange-100 text-mtu-orange-700 dark:bg-mtu-orange-900/30 dark:text-mtu-orange-400',
        danger: 'bg-mtu-orange-100 text-mtu-orange-700 dark:bg-mtu-orange-900/30 dark:text-mtu-orange-400',
        info: 'bg-mtu-turquoise-100 text-mtu-turquoise-700 dark:bg-mtu-turquoise-900/30 dark:text-mtu-turquoise-400',
        navy: 'bg-mtu-navy-100 text-mtu-navy-700 dark:bg-mtu-navy-800/60 dark:text-mtu-navy-200',
        orange: 'bg-mtu-orange-100 text-mtu-orange-700 dark:bg-mtu-orange-900/30 dark:text-mtu-orange-400',
        gold: 'bg-mtu-gold-100 text-mtu-gold-700 dark:bg-mtu-gold-900/30 dark:text-mtu-gold-400',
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
  success: 'bg-mtu-turquoise-500',
  warning: 'bg-mtu-gold-500',
  error: 'bg-mtu-orange-500',
  danger: 'bg-mtu-orange-500',
  info: 'bg-mtu-turquoise-500',
  navy: 'bg-mtu-navy-500',
  orange: 'bg-mtu-orange-500',
  gold: 'bg-mtu-gold-500',
  outline: 'bg-current',
  glass: 'bg-mtu-turquoise-500',
};

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  children?: ReactNode;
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
  
    // Accessibility: Reduced motion support
    const reducedMotion = usePrefersReducedMotion();
    const motionConfig = safeScaleVariants(reducedMotion);
    const springTransition = safeSpringTransition(reducedMotion);

    const badgeContent = (
      <>
        {dot && (
          <motion.span
            className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant || 'default'])}
            animate={dotPulse && !reducedMotion
              ? { scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }
              : undefined
            }
            transition={dotPulse && !reducedMotion
              ? { repeat: Infinity, duration: 1.5, ease: 'easeInOut' }
              : undefined
            }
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
            whileHover={reducedMotion ? undefined : { scale: 1.1 }}
            whileTap={reducedMotion ? undefined : { scale: 0.9 }}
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
          initial={motionConfig.initial}
          animate={motionConfig.animate}
          exit={motionConfig.exit}
          transition={springTransition}
          whileHover={reducedMotion ? undefined : { scale: 1.02 }}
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
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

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
          initial={reducedMotion ? { opacity: 0 } : { y: -10, opacity: 0 }}
          animate={reducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { y: 10, opacity: 0 }}
          transition={reducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 500, damping: 30 }
          }
        >
          {displayCount}
        </motion.span>
      </Badge>
    </AnimatePresence>
  );
}

// Badge Group - Multiple badges together
export interface BadgeGroupProps {
  children: ReactNode;
  max?: number;
  className?: string;
}

export function BadgeGroup({ children, max, className }: BadgeGroupProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  const badges = Array.isArray(children) ? children : [children];
  const visibleBadges = max ? badges.slice(0, max) : badges;
  const hiddenCount = max ? badges.length - max : 0;

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      <AnimatePresence mode="popLayout">
        {visibleBadges.map((badge, index) => (
          <motion.div
            key={index}
            layout={!reducedMotion}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            transition={reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 500, damping: 30 }
            }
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
