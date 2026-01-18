'use client';

import { motion } from 'framer-motion';
import { Download, Maximize2, RefreshCw } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ChartSkeleton } from './ChartSkeleton';
import { ChartError } from './ChartEmptyState';
import type { ChartWrapperProps } from './types';

/**
 * Glassmorphism tasarımlı chart wrapper komponenti
 *
 * Tüm chart komponentleri için ortak bir container sağlar.
 * - Backdrop blur efekti
 * - Dark mode desteği
 * - Loading skeleton
 * - Error state
 * - Export/Refresh/Fullscreen butonları
 * - Responsive tasarım
 */
export function ChartWrapper({
  title,
  subtitle,
  children,
  loading = false,
  error = null,
  height = 300,
  onRefresh,
  onExport,
  onFullscreen,
  headerActions,
  footer,
  className,
}: ChartWrapperProps) {
  const heightValue = typeof height === 'number' ? `${height}px` : height;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn(
        // Glassmorphism effect
        'backdrop-blur-xl bg-white/80 dark:bg-gray-900/80',
        'border border-white/20 dark:border-gray-700/30',
        'rounded-2xl shadow-xl',
        'overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200/50 dark:border-gray-700/50">
        <div className="flex items-center justify-between">
          {/* Title section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </h3>
            {subtitle && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {headerActions}

            {onRefresh && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onRefresh}
                disabled={loading}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  'hover:bg-gray-100 dark:hover:bg-gray-800',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
                aria-label="Yenile"
                title="Yenile"
              >
                <RefreshCw
                  className={cn(
                    'w-4 h-4 text-gray-500 dark:text-gray-400',
                    loading && 'animate-spin'
                  )}
                />
              </motion.button>
            )}

            {onExport && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onExport}
                disabled={loading}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  'hover:bg-gray-100 dark:hover:bg-gray-800',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
                aria-label="Dışa Aktar"
                title="Dışa Aktar"
              >
                <Download className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              </motion.button>
            )}

            {onFullscreen && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onFullscreen}
                disabled={loading}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  'hover:bg-gray-100 dark:hover:bg-gray-800',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
                aria-label="Tam Ekran"
                title="Tam Ekran"
              >
                <Maximize2 className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6" style={{ height: heightValue }}>
        {loading ? (
          <ChartSkeleton height={height} />
        ) : error ? (
          <ChartError message={error} onRetry={onRefresh} />
        ) : (
          children
        )}
      </div>

      {/* Footer */}
      {footer && (
        <div className="px-6 py-3 border-t border-gray-200/50 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/50">
          {footer}
        </div>
      )}
    </motion.div>
  );
}
