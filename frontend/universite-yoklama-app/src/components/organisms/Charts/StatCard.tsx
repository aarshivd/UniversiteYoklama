'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/utils/cn';
import { STAT_CARD_VARIANTS, STAT_CARD_SIZES } from './constants';
import type { StatCardProps } from './types';

/**
 * Glassmorphism tasarımlı istatistik kartı komponenti
 *
 * İstatistik verilerini görsel olarak çekici bir şekilde göstermek için kullanılır.
 * Trend göstergesi, çeşitli varyantlar ve boyutlar desteklenir.
 *
 * @example
 * ```tsx
 * <StatCard
 *   title="Toplam Öğrenci"
 *   value={1234}
 *   icon={Users}
 *   variant="success"
 *   trend={{ value: 12.5, label: 'geçen aya göre' }}
 * />
 * ```
 */
export function StatCard({
  title,
  value,
  icon: Icon,
  iconColor,
  iconBgColor,
  trend,
  subtitle,
  variant = 'default',
  size = 'md',
  loading = false,
  onClick,
  className,
}: StatCardProps) {
  const variantStyle = STAT_CARD_VARIANTS[variant];
  const sizeStyle = STAT_CARD_SIZES[size];

  // Determine trend direction
  const trendDirection = trend
    ? trend.isPositive !== undefined
      ? trend.isPositive
      : trend.value > 0
    : null;

  const TrendIcon = trend
    ? trend.value === 0
      ? Minus
      : trendDirection
        ? TrendingUp
        : TrendingDown
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={onClick ? { scale: 1.02, y: -2 } : undefined}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={cn(
        // Glassmorphism effect
        'backdrop-blur-xl bg-white/80 dark:bg-gray-900/80',
        'border border-white/20 dark:border-gray-700/30',
        'rounded-2xl shadow-lg',
        sizeStyle.card,
        // Interactive
        onClick && 'cursor-pointer hover:shadow-xl transition-shadow',
        className
      )}
    >
      <div className="flex items-start justify-between">
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <p
            className={cn(
              'font-medium text-gray-500 dark:text-gray-400 truncate',
              sizeStyle.title
            )}
          >
            {title}
          </p>

          {/* Value */}
          {loading ? (
            <div
              className={cn(
                'h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mt-2',
                size === 'sm' ? 'w-16' : 'w-24'
              )}
            />
          ) : (
            <p
              className={cn(
                'font-bold text-gray-900 dark:text-white mt-1 truncate',
                sizeStyle.value
              )}
            >
              {typeof value === 'number' ? value.toLocaleString('tr-TR') : value}
            </p>
          )}

          {/* Trend */}
          {trend && !loading && (
            <div className="flex items-center gap-1 mt-2 flex-wrap">
              {TrendIcon && (
                <TrendIcon
                  className={cn(
                    'w-4 h-4 flex-shrink-0',
                    trend.value === 0
                      ? 'text-gray-400'
                      : trendDirection
                        ? 'text-emerald-500'
                        : 'text-rose-500'
                  )}
                />
              )}
              <span
                className={cn(
                  'text-sm font-medium',
                  trend.value === 0
                    ? 'text-gray-400'
                    : trendDirection
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {trend.value > 0 ? '+' : ''}
                {trend.value.toFixed(1)}%
              </span>
              {trend.label && (
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {trend.label}
                </span>
              )}
            </div>
          )}

          {/* Subtitle */}
          {subtitle && !loading && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 truncate">
              {subtitle}
            </p>
          )}
        </div>

        {/* Icon */}
        <div
          className={cn(
            'rounded-xl flex items-center justify-center flex-shrink-0 ml-4',
            sizeStyle.icon,
            iconBgColor || variantStyle.iconBg
          )}
        >
          <Icon
            className={cn(sizeStyle.iconSize, iconColor || variantStyle.iconColor)}
          />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * StatCard Grid - Multiple stat cards in a responsive grid
 */
interface StatCardGridProps {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}

export function StatCardGrid({
  children,
  columns = 4,
  className,
}: StatCardGridProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  };

  return (
    <div className={cn('grid gap-4', gridCols[columns], className)}>
      {children}
    </div>
  );
}
