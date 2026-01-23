'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, AlertTriangle, BarChart3 } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { Spinner } from '@/components/atoms/Spinner';
import { Icon } from '@/components/atoms/Icon';

// Types
export interface ChartContainerProps extends VariantProps<typeof chartContainerVariants> {
  readonly title?: string;
  readonly description?: string;
  readonly children: ReactNode;
  readonly isLoading?: boolean;
  readonly isEmpty?: boolean;
  readonly error?: string | null;
  readonly onRetry?: () => void;
  readonly onRefresh?: () => void;
  readonly actions?: ReactNode;
  readonly footer?: ReactNode;
  readonly minHeight?: string;
  readonly className?: string;
  readonly contentClassName?: string;
}

const chartContainerVariants = cva(
  'rounded-2xl overflow-hidden transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-white dark:bg-mtu-navy-900 border border-mtu-gray-200 dark:border-mtu-navy-700',
        glass: 'backdrop-blur-md bg-white/80 dark:bg-mtu-navy-900/80 border border-white/20 dark:border-white/10',
        card: 'bg-white dark:bg-mtu-navy-900 shadow-lg',
        minimal: 'bg-transparent',
      },
      aspectRatio: {
        '16/9': 'aspect-video',
        '4/3': 'aspect-[4/3]',
        '1/1': 'aspect-square',
        '21/9': 'aspect-[21/9]',
        auto: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      aspectRatio: 'auto',
    },
  }
);

// Chart Skeleton Component
function ChartSkeleton({ minHeight }: Readonly<{ minHeight?: string }>) {
  const barHeights = [40, 70, 55, 85, 60, 45, 75] as const;

  return (
    <div
      className="flex flex-col items-center justify-center gap-4 p-8"
      style={{ minHeight: minHeight ?? '300px' }}
      aria-busy="true"
    >
      {/* Simulated bar chart skeleton */}
      <div className="flex items-end gap-3 h-32">
        {barHeights.map((height, index) => (
          <Skeleton
            key={`bar-skeleton-${index}`}
            className="w-8 rounded-t"
            height={`${height}%`}
            animation="wave"
          />
        ))}
      </div>
      {/* X-axis labels skeleton */}
      <div className="flex gap-3">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={`label-skeleton-${index}`} className="w-8 h-3" />
        ))}
      </div>
    </div>
  );
}

// Empty State Component
function ChartEmpty({
  title = 'Veri bulunamadı',
  description = 'Görüntülenecek grafik verisi bulunmuyor.',
  minHeight,
  reducedMotion = false,
}: Readonly<{
  title?: string;
  description?: string;
  minHeight?: string;
  reducedMotion?: boolean;
}>) {
  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reducedMotion ? { duration: 0 } : undefined}
      className="flex flex-col items-center justify-center text-center p-8"
      style={{ minHeight: minHeight ?? '300px' }}
    >
      <div className="w-16 h-16 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center mb-4">
        <Icon icon={BarChart3} size="xl" color="gray" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
        {title}
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 max-w-xs">
        {description}
      </p>
    </motion.div>
  );
}

// Error State Component
function ChartError({
  error,
  onRetry,
  minHeight,
  reducedMotion = false,
}: Readonly<{
  error: string;
  onRetry?: () => void;
  minHeight?: string;
  reducedMotion?: boolean;
}>) {
  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reducedMotion ? { duration: 0 } : undefined}
      className="flex flex-col items-center justify-center text-center p-8"
      style={{ minHeight: minHeight ?? '300px' }}
    >
      <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
        <Icon icon={AlertTriangle} size="xl" color="error" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
        Bir hata oluştu
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 max-w-xs mb-4">
        {error}
      </p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={RefreshCw}
        >
          Tekrar Dene
        </Button>
      )}
    </motion.div>
  );
}

// Loading Overlay Component
function ChartLoadingOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-mtu-navy-900/60 backdrop-blur-sm z-10"
    >
      <Spinner size="lg" variant="primary" />
    </motion.div>
  );
}

// Main ChartContainer Component
export function ChartContainer({
  title,
  description,
  children,
  isLoading = false,
  isEmpty = false,
  error = null,
  onRetry,
  onRefresh,
  actions,
  footer,
  variant = 'default',
  aspectRatio = 'auto',
  minHeight = '300px',
  className,
  contentClassName,
}: Readonly<ChartContainerProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const hasHeader = title || description || actions || onRefresh;

  // Determine content to render
  const renderContent = () => {
    if (error) {
      return (
        <ChartError
          error={error}
          onRetry={onRetry}
          minHeight={minHeight}
          reducedMotion={reducedMotion}
        />
      );
    }

    if (isLoading && isEmpty) {
      return <ChartSkeleton minHeight={minHeight} />;
    }

    if (isEmpty) {
      return <ChartEmpty minHeight={minHeight} reducedMotion={reducedMotion} />;
    }

    return (
      <div className={cn('relative', contentClassName)} style={{ minHeight }}>
        {isLoading && <ChartLoadingOverlay />}
        {children}
      </div>
    );
  };

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.3 }}
      className={cn(chartContainerVariants({ variant, aspectRatio }), className)}
    >
      {/* Header */}
      {hasHeader && (
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-mtu-gray-200 dark:border-mtu-navy-700">
          <div className="flex-1 min-w-0">
            {title && (
              <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
                {title}
              </h3>
            )}
            {description && (
              <p className="mt-1 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                {description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}
            {onRefresh && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRefresh}
                disabled={isLoading}
                aria-label="Yenile"
              >
                <RefreshCw
                  className={cn('w-4 h-4', isLoading && 'animate-spin')}
                  aria-hidden="true"
                />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {renderContent()}
      </div>

      {/* Footer */}
      {footer && (
        <div className="px-6 py-3 border-t border-mtu-gray-200 dark:border-mtu-navy-700 bg-mtu-gray-50 dark:bg-mtu-navy-800/50">
          {footer}
        </div>
      )}
    </motion.div>
  );
}

// Preset: Stat Chart Container (with summary stats in footer)
interface StatChartContainerProps extends ChartContainerProps {
  readonly stats?: ReadonlyArray<{
    readonly label: string;
    readonly value: string | number;
    readonly change?: {
      readonly value: number;
      readonly type: 'increase' | 'decrease';
    };
  }>;
}

export function StatChartContainer({
  stats,
  ...props
}: Readonly<StatChartContainerProps>) {
  const footer = stats && stats.length > 0 && (
    <div className="flex flex-wrap gap-6">
      {stats.map((stat, index) => (
        <div key={`stat-${stat.label}-${index}`} className="flex flex-col">
          <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {stat.label}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
              {stat.value}
            </span>
            {stat.change && (
              <span
                className={cn(
                  'text-xs font-medium',
                  stat.change.type === 'increase'
                    ? 'text-emerald-500'
                    : 'text-red-500'
                )}
              >
                {stat.change.type === 'increase' ? '+' : '-'}
                {Math.abs(stat.change.value)}%
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return <ChartContainer {...props} footer={footer} />;
}

export { chartContainerVariants };
