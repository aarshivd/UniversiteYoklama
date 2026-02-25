'use client';

import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

const progressRingVariants = cva('', {
  variants: {
    size: {
      sm: 'w-16 h-16',
      md: 'w-24 h-24',
      lg: 'w-32 h-32',
      xl: 'w-40 h-40',
    },
    variant: {
      default: 'text-mtu-turquoise-500',
      primary: 'text-mtu-navy-500',
      success: 'text-mtu-turquoise-500',
      warning: 'text-mtu-gold-500',
      danger: 'text-mtu-orange-500',
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'default',
  },
});

// Color-only map (CVA'nın varsayılan size class'ını text/circle'a uygulamasını önler)
const variantColorMap: Record<string, string> = {
  default: 'text-mtu-turquoise-500',
  primary: 'text-mtu-navy-500',
  success: 'text-mtu-turquoise-500',
  warning: 'text-mtu-gold-500',
  danger: 'text-mtu-orange-500',
};

export interface ProgressRingProps extends Omit<VariantProps<typeof progressRingVariants>, 'size'> {
  readonly value: number; // 0-100
  readonly max?: number;
  readonly label?: string;
  readonly showValue?: boolean;
  readonly strokeWidth?: number;
  readonly className?: string;
  readonly animated?: boolean;
  /** Size variant or custom pixel size */
  readonly size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  /** Custom color (overrides variant) */
  readonly color?: string;
}

const sizeMap = {
  sm: { size: 64, stroke: 4 },
  md: { size: 96, stroke: 6 },
  lg: { size: 128, stroke: 8 },
  xl: { size: 160, stroke: 10 },
} as const;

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
    },
    ref
  ) => {
    const reducedMotion = usePrefersReducedMotion();
    const shouldAnimate = animated && !reducedMotion;
    const rawValue = (value / max) * 100;
    const normalizedValue = Number.isFinite(rawValue) ? Math.min(Math.max(rawValue, 0), 100) : 0;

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
      >
        <div
          className={cn('relative', !isCustomSize && progressRingVariants({ size: sizeKey }))}
          style={isCustomSize ? { width: dimensions.size, height: dimensions.size } : undefined}
        >
          <svg
            className="transform -rotate-90"
            width={dimensions.size}
            height={dimensions.size}
            aria-label={label || `İlerleme: %${normalizedValue.toFixed(0)}`}
            role="progressbar"
            aria-valuenow={normalizedValue}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* Altın→Turkuaz→Lacivert gradyan tanımı */}
            <defs>
              <linearGradient id={`ring-gradient-${variant}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--color-mtu-gold-400)" />
                <stop offset="25%" stopColor="var(--color-mtu-turquoise-400)" />
                <stop offset="60%" stopColor="var(--color-mtu-turquoise-500)" />
                <stop offset="100%" stopColor="var(--color-mtu-navy-600)" />
              </linearGradient>
            </defs>

            {/* Background circle */}
            <circle
              cx={dimensions.size / 2}
              cy={dimensions.size / 2}
              r={radius}
              stroke={color || `url(#ring-gradient-${variant})`}
              strokeWidth={strokeWidth || dimensions.stroke}
              fill="none"
              className={cn(!color && 'text-mtu-gray-200 dark:text-mtu-gray-700')}
              opacity={0.15}
            />

            {/* Progress circle */}
            {shouldAnimate ? (
              <motion.circle
                cx={dimensions.size / 2}
                cy={dimensions.size / 2}
                r={radius}
                stroke={color || `url(#ring-gradient-${variant})`}
                strokeWidth={strokeWidth || dimensions.stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            ) : (
              <circle
                cx={dimensions.size / 2}
                cy={dimensions.size / 2}
                r={radius}
                stroke={color || `url(#ring-gradient-${variant})`}
                strokeWidth={strokeWidth || dimensions.stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            )}
          </svg>

          {showValue && (
            <div className="absolute inset-0 flex items-center justify-center">
              {shouldAnimate ? (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className={cn(
                    'text-sm font-bold',
                    !color && variantColorMap[variant ?? 'default'],
                    isCustomSize && 'text-xs',
                    !isCustomSize && sizeKey === 'sm' && 'text-xs',
                    !isCustomSize && sizeKey === 'lg' && 'text-lg',
                    !isCustomSize && sizeKey === 'xl' && 'text-xl'
                  )}
                  style={color ? { color } : undefined}
                >
                  %{normalizedValue.toFixed(0)}
                </motion.span>
              ) : (
                <span
                  className={cn(
                    'text-sm font-bold',
                    !color && variantColorMap[variant ?? 'default'],
                    isCustomSize && 'text-xs',
                    !isCustomSize && sizeKey === 'sm' && 'text-xs',
                    !isCustomSize && sizeKey === 'lg' && 'text-lg',
                    !isCustomSize && sizeKey === 'xl' && 'text-xl'
                  )}
                  style={color ? { color } : undefined}
                >
                  %{normalizedValue.toFixed(0)}
                </span>
              )}
            </div>
          )}
        </div>

        {label && (
          shouldAnimate ? (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-sm font-medium text-mtu-gray-700 dark:text-mtu-gray-300 text-center"
            >
              {label}
            </motion.p>
          ) : (
            <p className="text-sm font-medium text-mtu-gray-700 dark:text-mtu-gray-300 text-center">
              {label}
            </p>
          )
        )}
      </div>
    );
  }
);

ProgressRing.displayName = 'ProgressRing';

export default ProgressRing;
