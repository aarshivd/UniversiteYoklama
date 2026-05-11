'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeScaleVariants } from '@/utils/motion';
import type { ChartTooltipProps } from './types';


export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
  className,
}: ChartTooltipProps) {
  const reducedMotion = usePrefersReducedMotion();
  const motionVariants = safeScaleVariants(reducedMotion);

  if (!active || !payload?.length) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={motionVariants.initial}
        animate={motionVariants.animate}
        exit={motionVariants.exit}
        transition={motionVariants.transition}
        className={cn(
          'backdrop-blur-xl bg-white/90 dark:bg-mtu-navy-900/90',
          'border border-white/30 dark:border-mtu-navy-600/30',
          'rounded-xl shadow-2xl',
          'px-4 py-3',
          'min-w-[150px]',
          'z-50',
          className
        )}
      >
        {}
        {label !== undefined && label !== null && (
          <p className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 mb-2 border-b border-mtu-navy-100/50 dark:border-mtu-navy-700/50 pb-2">
            {labelFormatter ? labelFormatter(String(label)) : String(label)}
          </p>
        )}

        {}
        <div className="space-y-1.5">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                  {entry.name}
                </span>
              </div>
              <span className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                {formatter
                  ? formatter(entry.value, entry.name)
                  : entry.value.toLocaleString('tr-TR')}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}



export function percentageFormatter(value: number): string {
  return `%${value.toFixed(1)}`;
}


export function dateFormatter(date: string): string {
  try {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date;
  }
}


export function shortDateFormatter(date: string): string {
  try {
    return new Date(date).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return date;
  }
}


export function monthFormatter(date: string): string {
  try {
    return new Date(date).toLocaleDateString('tr-TR', {
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return date;
  }
}


export function numberFormatter(value: number): string {
  return value.toLocaleString('tr-TR');
}


export function currencyFormatter(value: number): string {
  return value.toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });
}

