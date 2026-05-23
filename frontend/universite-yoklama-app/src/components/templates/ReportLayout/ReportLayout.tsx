'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, FileBarChart, RefreshCw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import { Button } from '@/components/atoms/Button';
import { EmptyState } from '@/components/molecules/EmptyState';
import { useTranslation } from '@/hooks/useTranslation';

export interface ReportLayoutProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: LucideIcon;
  readonly heroExtra?: ReactNode;
  readonly toolbar?: ReactNode;
  readonly isLoading: boolean;
  readonly error?: string | null;
  readonly isEmpty: boolean;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
  readonly emptyIcon?: LucideIcon;
  readonly onRetry?: () => void;
  readonly children: ReactNode;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

export function ReportLayout({
  title,
  subtitle,
  icon: Icon = FileBarChart,
  heroExtra,
  toolbar,
  isLoading,
  error,
  isEmpty,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  onRetry,
  children,
}: ReportLayoutProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('report.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]" role="alert">
        <GlassCard variant="light" padding="lg" className="max-w-md text-center">
          <div className="mx-auto mb-4 w-fit p-3 rounded-xl bg-mtu-orange-100/80 dark:bg-mtu-orange-500/10">
            <AlertTriangle className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
            {t('report.errorTitle')}
          </h3>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">{error}</p>
          {onRetry && (
            <Button variant="primary" onClick={onRetry}>
              <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
              {t('common.retry')}
            </Button>
          )}
        </GlassCard>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2 sm:gap-3">
            <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{title}</span>
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
              {subtitle}
            </p>
          )}
        </div>
        {heroExtra && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {heroExtra}
          </div>
        )}
      </motion.div>

      {toolbar && (
        <motion.div variants={itemVariants}>
          {toolbar}
        </motion.div>
      )}

      {isEmpty ? (
        <motion.div variants={itemVariants}>
          <EmptyState
            icon={emptyIcon ?? FileBarChart}
            title={emptyTitle ?? t('report.notFound')}
            description={emptyDescription ?? t('report.notFoundDesc')}
          />
        </motion.div>
      ) : (
        children
      )}
    </motion.div>
  );
}

export default ReportLayout;
