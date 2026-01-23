'use client';

import React, { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const glassCardVariants = cva(
  'rounded-2xl border transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-white dark:bg-mtu-navy-800/60 dark:backdrop-blur-md border-mtu-gray-200 dark:border-white/10',
        light: 'bg-white/90 dark:bg-mtu-navy-800/40 backdrop-blur-lg border-mtu-gray-200/80 dark:border-white/20',
        strong: 'bg-white dark:bg-mtu-navy-800/80 dark:backdrop-blur-xl border-mtu-gray-300 dark:border-white/30',
        colored: 'bg-mtu-turquoise-50 dark:bg-turquoise-500/10 backdrop-blur-lg border-mtu-turquoise-200 dark:border-turquoise-500/20',
        gradient: 'backdrop-blur-xl bg-gradient-to-br from-mtu-navy-800/90 via-mtu-turquoise-900/50 to-mtu-navy-900/90 border-mtu-turquoise-500/30',
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      shadow: {
        none: '',
        sm: 'shadow-lg',
        md: 'shadow-xl',
        lg: 'shadow-2xl',
      },
      hover: {
        none: '',
        lift: 'hover:scale-[1.02] hover:shadow-xl',
        glow: 'hover:border-white/40 hover:shadow-lg hover:shadow-turquoise-500/20',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      shadow: 'md',
      hover: 'none',
    },
  }
);

export interface GlassCardProps
  extends Omit<HTMLMotionProps<'div'>, 'children'>,
    VariantProps<typeof glassCardVariants> {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  (
    {
      children,
      header,
      footer,
      variant,
      padding,
      shadow,
      hover,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        whileHover={hover === 'lift' ? { scale: 1.02 } : hover === 'glow' ? { scale: 1.01 } : undefined}
        className={cn(glassCardVariants({ variant, padding, shadow, hover, className }))}
        {...props}
      >
        {header && (
          <div className="border-b border-mtu-gray-200 dark:border-white/10 pb-4 mb-4">
            {header}
          </div>
        )}

        <div className="flex-1">{children}</div>

        {footer && (
          <div className="border-t border-mtu-gray-200 dark:border-white/10 pt-4 mt-4">
            {footer}
          </div>
        )}
      </motion.div>
    );
  }
);

GlassCard.displayName = 'GlassCard';

export default GlassCard;

