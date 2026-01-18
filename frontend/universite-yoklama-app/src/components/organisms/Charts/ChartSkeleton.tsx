'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import type { ChartSkeletonProps } from './types';

/**
 * Chart için loading skeleton komponenti
 *
 * Farklı chart tipleri için özelleştirilmiş skeleton animasyonları sağlar.
 */
export function ChartSkeleton({
  height = 300,
  type = 'line',
  className,
}: ChartSkeletonProps) {
  const heightValue = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={cn('w-full animate-pulse', className)}
      style={{ height: heightValue }}
    >
      {type === 'line' && <LineChartSkeleton />}
      {type === 'bar' && <BarChartSkeleton />}
      {type === 'pie' && <PieChartSkeleton />}
      {type === 'area' && <AreaChartSkeleton />}
    </div>
  );
}

function LineChartSkeleton() {
  return (
    <div className="h-full w-full flex flex-col">
      {/* Y axis labels */}
      <div className="flex h-full">
        <div className="w-12 flex flex-col justify-between py-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-3 w-8 rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        {/* Chart area */}
        <div className="flex-1 relative">
          {/* Grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-px bg-gray-100 dark:bg-gray-800"
              />
            ))}
          </div>

          {/* Line path placeholder */}
          <motion.div
            className="absolute bottom-1/4 left-0 right-0 h-px"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1, repeat: Infinity, repeatType: 'reverse' }}
          >
            <svg className="w-full h-16" preserveAspectRatio="none">
              <path
                d="M0,40 Q50,10 100,30 T200,20 T300,35 T400,15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-gray-200 dark:text-gray-700"
              />
            </svg>
          </motion.div>
        </div>
      </div>

      {/* X axis labels */}
      <div className="flex justify-between pl-12 pt-2">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-700"
          />
        ))}
      </div>
    </div>
  );
}

function BarChartSkeleton() {
  return (
    <div className="h-full w-full flex flex-col">
      {/* Y axis labels */}
      <div className="flex h-full">
        <div className="w-12 flex flex-col justify-between py-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-3 w-8 rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        {/* Bars */}
        <div className="flex-1 flex items-end justify-around gap-4 pb-2">
          {[65, 85, 45, 70, 55, 90].map((h, i) => (
            <motion.div
              key={i}
              className="w-8 rounded-t bg-gray-200 dark:bg-gray-700"
              initial={{ height: 0 }}
              animate={{ height: `${h}%` }}
              transition={{
                duration: 0.5,
                delay: i * 0.1,
                repeat: Infinity,
                repeatType: 'reverse',
                repeatDelay: 1,
              }}
            />
          ))}
        </div>
      </div>

      {/* X axis labels */}
      <div className="flex justify-around pl-12 pt-2">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-700"
          />
        ))}
      </div>
    </div>
  );
}

function PieChartSkeleton() {
  return (
    <div className="h-full w-full flex items-center justify-center">
      <div className="relative">
        {/* Outer ring */}
        <motion.div
          className="w-40 h-40 rounded-full border-[24px] border-gray-200 dark:border-gray-700"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />

        {/* Inner circle (for donut) */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-white dark:bg-gray-900" />
        </div>

        {/* Center text placeholder */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="h-6 w-12 rounded bg-gray-200 dark:bg-gray-700 mb-1" />
          <div className="h-3 w-16 rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      </div>

      {/* Legend */}
      <div className="ml-8 space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AreaChartSkeleton() {
  return (
    <div className="h-full w-full flex flex-col">
      {/* Y axis labels */}
      <div className="flex h-full">
        <div className="w-12 flex flex-col justify-between py-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-3 w-8 rounded bg-gray-200 dark:bg-gray-700"
            />
          ))}
        </div>

        {/* Chart area */}
        <div className="flex-1 relative overflow-hidden">
          {/* Grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-px bg-gray-100 dark:bg-gray-800"
              />
            ))}
          </div>

          {/* Area fill */}
          <motion.div
            className="absolute bottom-0 left-0 right-0"
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 0.6 }}
            transition={{ duration: 1.5, repeat: Infinity, repeatType: 'reverse' }}
          >
            <svg className="w-full h-32" preserveAspectRatio="none">
              <path
                d="M0,80 Q50,30 100,50 T200,40 T300,55 T400,25 L400,100 L0,100 Z"
                fill="currentColor"
                className="text-gray-200 dark:text-gray-700"
              />
            </svg>
          </motion.div>
        </div>
      </div>

      {/* X axis labels */}
      <div className="flex justify-between pl-12 pt-2">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-700"
          />
        ))}
      </div>
    </div>
  );
}
