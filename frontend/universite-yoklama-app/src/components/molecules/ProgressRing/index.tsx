'use client';

import React, { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const progressRingVariants = cva('', {
  variants: {
    size: {
      sm: 'w-16 h-16',
      md: 'w-24 h-24',
      lg: 'w-32 h-32',
      xl: 'w-40 h-40',
    },
    variant: {
      default: 'text-turquoise-500',
      primary: 'text-navy-500',
      success: 'text-green-500',
      warning: 'text-yellow-500',
      danger: 'text-red-500',
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'default',
  },
});

export interface ProgressRingProps extends Omit<VariantProps<typeof progressRingVariants>, 'size'> {
  value: number; // 0-100
  max?: number;
  label?: string;
  showValue?: boolean;
  strokeWidth?: number;
  className?: string;
  animated?: boolean;
  /** Size variant or custom pixel size */
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  /** Custom color (overrides variant) */
  color?: string;
}

const sizeMap = {
  sm: { size: 64, stroke: 4 },
  md: { size: 96, stroke: 6 },
  lg: { size: 128, stroke: 8 },
  xl: { size: 160, stroke: 10 },
};

export const ProgressRing = forwardRef<HTMLDivElement, ProgressRingProps>(
  (
    {
      value,
      max = 100,
      label,
      showValue = true,
      strokeWidth,
      size = 'md',
      variant = 'default',
      className,
      animated = true,
      color,
      ...props
    },
    ref
  ) => {
    const normalizedValue = Math.min(Math.max((value / max) * 100, 0), 100);

    // Handle both string variants and numeric sizes
    const isCustomSize = typeof size === 'number';
    const sizeKey = isCustomSize ? 'sm' : (size ?? 'md');
    const dimensions = isCustomSize
      ? { size, stroke: Math.max(2, Math.round(size / 16)) }
      : sizeMap[sizeKey];

    const radius = (dimensions.size - (strokeWidth || dimensions.stroke)) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (normalizedValue / 100) * circumference;

    return (
      <div
        ref={ref}
        className={cn('relative inline-flex flex-col items-center gap-2', className)}
        {...props}
      >
        <div
          className={cn('relative', !isCustomSize && progressRingVariants({ size: sizeKey }))}
          style={isCustomSize ? { width: dimensions.size, height: dimensions.size } : undefined}
        >
          <svg
            className="transform -rotate-90"
            width={dimensions.size}
            height={dimensions.size}
            aria-label={label || `Progress: ${normalizedValue.toFixed(0)}%`}
            role="progressbar"
            aria-valuenow={normalizedValue}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* Background circle */}
            <circle
              cx={dimensions.size / 2}
              cy={dimensions.size / 2}
              r={radius}
              stroke={color || 'currentColor'}
              strokeWidth={strokeWidth || dimensions.stroke}
              fill="none"
              className={cn(!color && 'text-gray-200 dark:text-gray-700')}
              opacity={0.3}
            />

            {/* Progress circle */}
            {animated ? (
              <motion.circle
                cx={dimensions.size / 2}
                cy={dimensions.size / 2}
                r={radius}
                stroke={color || 'currentColor'}
                strokeWidth={strokeWidth || dimensions.stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className={cn(!color && progressRingVariants({ variant }))}
              />
            ) : (
              <circle
                cx={dimensions.size / 2}
                cy={dimensions.size / 2}
                r={radius}
                stroke={color || 'currentColor'}
                strokeWidth={strokeWidth || dimensions.stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className={cn(!color && progressRingVariants({ variant }))}
              />
            )}
          </svg>

          {showValue && (
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className={cn(
                  'text-sm font-bold',
                  !color && progressRingVariants({ variant }),
                  isCustomSize && 'text-xs',
                  !isCustomSize && sizeKey === 'sm' && 'text-xs',
                  !isCustomSize && sizeKey === 'lg' && 'text-lg',
                  !isCustomSize && sizeKey === 'xl' && 'text-xl'
                )}
                style={color ? { color } : undefined}
              >
                {normalizedValue.toFixed(0)}%
              </motion.span>
            </div>
          )}
        </div>

        {label && (
          <motion.p
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-sm font-medium text-gray-700 dark:text-gray-300 text-center"
          >
            {label}
          </motion.p>
        )}
      </div>
    );
  }
);

ProgressRing.displayName = 'ProgressRing';

export default ProgressRing;