'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeScaleVariants } from '@/utils/motion';
import type { ChartTooltipProps } from './types';

/**
 * Glassmorphism tasarımlı custom tooltip komponenti
 *
 * Recharts ile kullanılmak üzere tasarlanmış özel tooltip.
 * Accessibility: prefers-reduced-motion desteği
 *
 * @example
 * ```tsx
 * <LineChart>
 *   <Tooltip content={<ChartTooltip />} />
 * </LineChart>
 * ```
 */
export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
  className,
}: ChartTooltipProps) {
  // Accessibility: Reduced motion support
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
          // Glassmorphism effect
          'backdrop-blur-xl bg-white/90 dark:bg-mtu-navy-900/90',
          'border border-white/30 dark:border-mtu-navy-600/30',
          'rounded-xl shadow-2xl',
          'px-4 py-3',
          'min-w-[150px]',
          'z-50',
          className
        )}
      >
        {/* Label */}
        {label !== undefined && label !== null && (
          <p className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300 mb-2 border-b border-mtu-navy-100/50 dark:border-mtu-navy-700/50 pb-2">
            {labelFormatter ? labelFormatter(String(label)) : String(label)}
          </p>
        )}

        {/* Values */}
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

// ═══════════════════════════════════════════════════════════════
// HELPER FORMATTERS
// ═══════════════════════════════════════════════════════════════

/**
 * Yüzde değeri formatlar
 * @example percentageFormatter(85.5) // "%85.5"
 */
export function percentageFormatter(value: number): string {
  return `%${value.toFixed(1)}`;
}

/**
 * Tarih değeri formatlar
 * @example dateFormatter("2024-01-15") // "15 Oca 2024"
 */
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

/**
 * Kısa tarih formatlar
 * @example shortDateFormatter("2024-01-15") // "15 Oca"
 */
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

/**
 * Ay formatlar
 * @example monthFormatter("2024-01-15") // "Ocak 2024"
 */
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

/**
 * Sayı değeri formatlar (binlik ayraçlı)
 * @example numberFormatter(1234567) // "1.234.567"
 */
export function numberFormatter(value: number): string {
  return value.toLocaleString('tr-TR');
}

/**
 * Para birimi formatlar
 * @example currencyFormatter(1234.56) // "₺1.234,56"
 */
export function currencyFormatter(value: number): string {
  return value.toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });
}
