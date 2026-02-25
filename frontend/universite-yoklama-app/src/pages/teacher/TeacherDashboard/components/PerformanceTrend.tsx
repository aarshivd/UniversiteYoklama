'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Award, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { Badge } from '@/components/atoms/Badge';
import { Skeleton } from '@/components/atoms/Skeleton';
import type { TeacherPerformance } from '@/types/dashboard.types';

interface PerformanceTrendProps {
  readonly performance: TeacherPerformance | null;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function PerformanceTrend({
  performance,
  isLoading,
  reducedMotion = false,
}: Readonly<PerformanceTrendProps>) {
  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="20px" width="160px" className="mb-4 rounded" />
          <div className="flex items-center gap-6">
            <Skeleton variant="card" height="128px" width="128px" className="rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton variant="card" height="16px" className="rounded" />
              <Skeleton variant="card" height="16px" width="75%" className="rounded" />
              <Skeleton variant="card" height="16px" width="50%" className="rounded" />
            </div>
          </div>
        </div>
      </GlassCard>
    );
  }

  if (!performance) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Performans Trendi</h3>
        </div>
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Henüz performans verisi yok</p>
        </div>
      </GlassCard>
    );
  }

  const TrendIcon = performance.trendDirection === 'up'
    ? TrendingUp
    : performance.trendDirection === 'down'
      ? TrendingDown
      : Minus;

  const trendColor = performance.trendDirection === 'up'
    ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
    : performance.trendDirection === 'down'
      ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
      : 'text-mtu-gray-500 dark:text-mtu-gray-400';

  const trendBg = performance.trendDirection === 'up'
    ? 'bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10'
    : performance.trendDirection === 'down'
      ? 'bg-mtu-orange-100/50 dark:bg-mtu-orange-500/10'
      : 'bg-mtu-gray-100/50 dark:bg-mtu-gray-500/10';

  const ringVariant = performance.thisMonthAttendanceRate >= 80
    ? 'default' as const
    : performance.thisMonthAttendanceRate >= 60
      ? 'warning' as const
      : 'danger' as const;

  return (
    <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Performans Trendi</h3>
      </div>

      <div className="flex items-center gap-6">
        {/* Attendance Ring */}
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.5 }}
        >
          <ProgressRing
            value={performance.thisMonthAttendanceRate}
            size="lg"
            variant={ringVariant}
            label="Bu Ay"
            showValue
          />
        </motion.div>

        {/* Details */}
        <div className="flex-1 space-y-3">
          {/* Trend */}
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg ${trendBg} flex items-center justify-center`}>
              <TrendIcon className={`w-4 h-4 ${trendColor}`} aria-hidden="true" />
            </div>
            <div>
              <p className={`text-sm font-semibold ${trendColor}`}>
                {performance.trendDirection === 'up' ? '+' : performance.trendDirection === 'down' ? '-' : ''}
                %{performance.trendPercentage.toFixed(1)}
              </p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-500">Geçen aya göre</p>
            </div>
          </div>

          {/* Last month comparison */}
          <div className="p-2 rounded-lg glass-inner bg-mtu-navy-50/50 dark:bg-mtu-navy-800/30 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            Geçen ay: <span className="text-mtu-navy-900 dark:text-white font-semibold">%{performance.lastMonthAttendanceRate.toFixed(1)}</span>
          </div>

          {/* Best & Worst courses */}
          <div className="space-y-1.5">
            {performance.mostAttendedCourseName && (
              <div className="flex items-center gap-1.5 text-xs">
                <Award className="w-3 h-3 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 shrink-0" aria-hidden="true" />
                <span className="text-mtu-gray-500 dark:text-mtu-gray-400">En iyi:</span>
                <Badge variant="primary" size="xs">{performance.mostAttendedCourseName}</Badge>
              </div>
            )}
            {performance.leastAttendedCourseName && (
              <div className="flex items-center gap-1.5 text-xs">
                <AlertTriangle className="w-3 h-3 text-mtu-orange-600 dark:text-mtu-orange-400 shrink-0" aria-hidden="true" />
                <span className="text-mtu-gray-500 dark:text-mtu-gray-400">En düşük:</span>
                <Badge variant="warning" size="xs">{performance.leastAttendedCourseName}</Badge>
              </div>
            )}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
