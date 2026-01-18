'use client';

import { motion } from 'framer-motion';
import { BarChart3, RefreshCw, AlertTriangle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/atoms/Button';
import type { ChartEmptyStateProps, ChartErrorProps } from './types';

/**
 * Chart için boş veri durumu komponenti
 *
 * Veri olmadığında kullanıcıya bilgilendirici bir mesaj gösterir.
 */
export function ChartEmptyState({
  title = 'Veri Bulunamadı',
  description = 'Görüntülenecek veri bulunmuyor. Lütfen farklı filtreler deneyin.',
  icon: Icon = BarChart3,
  action,
  className,
}: ChartEmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col items-center justify-center h-full min-h-[200px] p-6 text-center',
        className
      )}
    >
      {/* Icon */}
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mb-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          <Icon className="w-8 h-8 text-gray-400 dark:text-gray-500" />
        </div>
      </motion.div>

      {/* Title */}
      <motion.h4
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="text-base font-semibold text-gray-900 dark:text-white mb-1"
      >
        {title}
      </motion.h4>

      {/* Description */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="text-sm text-gray-500 dark:text-gray-400 max-w-xs"
      >
        {description}
      </motion.p>

      {/* Action button */}
      {action && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.4 }}
          className="mt-4"
        >
          <Button
            variant="outline"
            size="sm"
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}

/**
 * Chart için hata durumu komponenti
 *
 * Veri yüklenirken bir hata oluştuğunda kullanıcıya bilgi verir.
 */
export function ChartError({
  message,
  onRetry,
  className,
}: ChartErrorProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col items-center justify-center h-full min-h-[200px] p-6 text-center',
        className
      )}
    >
      {/* Icon */}
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mb-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
        </div>
      </motion.div>

      {/* Title */}
      <motion.h4
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="text-base font-semibold text-gray-900 dark:text-white mb-1"
      >
        Bir Hata Oluştu
      </motion.h4>

      {/* Error message */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-4"
      >
        {message}
      </motion.p>

      {/* Retry button */}
      {onRetry && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.4 }}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
