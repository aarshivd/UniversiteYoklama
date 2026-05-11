'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import type { ChartLegendProps } from './types';


export function ChartLegend({ payload, className }: ChartLegendProps) {
  if (!payload?.length) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center gap-4 py-2',
        className
      )}
    >
      {payload.map((entry, index) => (
        <motion.div
          key={entry.id || index}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, delay: index * 0.05 }}
          className="flex items-center gap-2"
        >
          {}
          <span
            className={cn(
              'w-3 h-3 rounded-full flex-shrink-0',
              entry.type === 'line' && 'w-4 h-0.5 rounded-full'
            )}
            style={{ backgroundColor: entry.color }}
          />
          {}
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {entry.value}
          </span>
        </motion.div>
      ))}
    </div>
  );
}


export function ChartLegendVertical({ payload, className }: ChartLegendProps) {
  if (!payload?.length) return null;

  return (
    <div className={cn('flex flex-col gap-2 py-2', className)}>
      {payload.map((entry, index) => (
        <motion.div
          key={entry.id || index}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, delay: index * 0.05 }}
          className="flex items-center gap-2"
        >
          {}
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          {}
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {entry.value}
          </span>
        </motion.div>
      ))}
    </div>
  );
}


interface InteractiveLegendProps extends ChartLegendProps {

  hiddenItems?: string[];

  onToggle?: (dataKey: string) => void;
}

export function ChartLegendInteractive({
  payload,
  hiddenItems = [],
  onToggle,
  className,
}: InteractiveLegendProps) {
  if (!payload?.length) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center gap-4 py-2',
        className
      )}
    >
      {payload.map((entry, index) => {
        const isHidden = hiddenItems.includes(entry.id || entry.value);

        return (
          <motion.button
            key={entry.id || index}
            type="button"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            onClick={() => onToggle?.(entry.id || entry.value)}
            className={cn(
              'flex items-center gap-2 px-2 py-1 rounded-lg transition-all',
              'hover:bg-gray-100 dark:hover:bg-gray-800',
              isHidden && 'opacity-50'
            )}
          >
            {}
            <span
              className={cn(
                'w-3 h-3 rounded-full flex-shrink-0 transition-colors',
                isHidden && 'bg-gray-300 dark:bg-gray-600'
              )}
              style={{
                backgroundColor: isHidden ? undefined : entry.color,
              }}
            />
            {}
            <span
              className={cn(
                'text-sm transition-colors',
                isHidden
                  ? 'text-gray-400 dark:text-gray-500 line-through'
                  : 'text-gray-600 dark:text-gray-400'
              )}
            >
              {entry.value}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

