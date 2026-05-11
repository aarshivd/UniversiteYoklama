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
        default: [
          'bg-mtu-navy-50/40 backdrop-blur-xl border-mtu-navy-200/25',
          'shadow-[0_8px_32px_rgba(38,47,89,0.10),inset_0_1px_0_rgba(255,255,255,0.7)]',
          'dark:bg-mtu-navy-800/50 dark:backdrop-blur-xl dark:border-white/10',
          'dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)]',
        ].join(' '),
        light: [
          'bg-white/50 backdrop-blur-lg border-white/60',
          'shadow-[0_4px_24px_rgba(38,47,89,0.04),inset_0_1px_0_rgba(255,255,255,0.5)]',
          'dark:bg-mtu-navy-800/35 dark:backdrop-blur-lg dark:border-white/15',
          'dark:shadow-[0_4px_24px_rgba(0,0,0,0.15)]',
        ].join(' '),
        strong: [
          'bg-white/85 backdrop-blur-xl border-white/90',
          'shadow-[0_12px_40px_rgba(38,47,89,0.08),inset_0_1px_0_rgba(255,255,255,0.7)]',
          'dark:bg-mtu-navy-800/70 dark:backdrop-blur-xl dark:border-white/20',
          'dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)]',
        ].join(' '),
        colored: [
          'bg-mtu-turquoise-50/70 backdrop-blur-lg border-mtu-turquoise-300/40',
          'shadow-[0_8px_32px_rgba(18,167,205,0.10),inset_0_1px_0_rgba(255,255,255,0.6)]',
          'dark:bg-mtu-turquoise-900/15 dark:backdrop-blur-lg dark:border-mtu-turquoise-500/20',
          'dark:shadow-[0_8px_32px_rgba(18,167,205,0.08)]',
        ].join(' '),
        gradient: [
          'backdrop-blur-xl',
          'bg-gradient-to-br from-mtu-navy-600/90 via-mtu-turquoise-600/70 to-mtu-navy-700/90',
          'border-mtu-turquoise-400/30',
          'shadow-[0_12px_40px_rgba(38,47,89,0.15)]',
          'dark:from-mtu-navy-800/90 dark:via-mtu-turquoise-900/50 dark:to-mtu-navy-900/90',
          'dark:border-mtu-turquoise-500/25',
          'dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)]',
        ].join(' '),
        mini: [
          'bg-white/50 backdrop-blur-md border-white/60',
          'shadow-[0_4px_16px_rgba(38,47,89,0.04),inset_0_1px_0_rgba(255,255,255,0.4)]',
          'dark:bg-mtu-navy-800/30 dark:backdrop-blur-md dark:border-white/8',
          'dark:shadow-[0_4px_16px_rgba(0,0,0,0.12)]',
        ].join(' '),
      },
      padding: {
        none: 'p-0',
        xs: 'p-3',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      shadow: {
        none: '',
        xs: 'shadow-md',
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
          <div className="border-b border-mtu-navy-100/50 dark:border-white/10 pb-4 mb-4">
            {header}
          </div>
        )}

        <div className="flex-1">{children}</div>

        {footer && (
          <div className="border-t border-mtu-navy-100/50 dark:border-white/10 pt-4 mt-4">
            {footer}
          </div>
        )}
      </motion.div>
    );
  }
);

GlassCard.displayName = 'GlassCard';

export default GlassCard;


