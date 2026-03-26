'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, UserX, BookOpen, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import type { RiskData } from '../types';

interface RiskAnalysisProps {
  readonly data: readonly RiskData[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function RiskAnalysis({
  data,
  isLoading = false,
  reducedMotion = false,
}: Readonly<RiskAnalysisProps>) {
  const { t } = useTranslation();
  // Loading state
  if (isLoading) {
    return (
      <div aria-busy="true">
        <div className="grid grid-cols-3 gap-3 mb-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={`summary-skeleton-${i}`} variant="glass" height="80px" className="rounded-xl" />
          ))}
        </div>
        <div className="space-y-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={`course-skeleton-${i}`} variant="glass" height="64px" className="rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const totalWarning = data.reduce((sum, d) => sum + d.warningCount, 0);
  const totalCritical = data.reduce((sum, d) => sum + d.criticalCount, 0);
  const totalAtRisk = totalWarning + totalCritical;

  // Empty state - no risk
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <div className="w-16 h-16 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">{t('report.noRiskStudents')}</h3>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-center">
          {t('report.noRiskDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <motion.div
        className="grid grid-cols-3 gap-3"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: reducedMotion ? { duration: 0 } : { staggerChildren: 0.1 },
          },
        }}
      >
        <motion.div
          className="p-3 rounded-xl glass-inner border border-mtu-navy-200/30 dark:border-white/10 text-center"
          variants={{
            hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 },
            visible: {
              opacity: 1,
              scale: 1,
              transition: reducedMotion ? { duration: 0 } : { duration: 0.2 },
            },
          }}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            <UserX className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{totalAtRisk}</p>
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.totalAtRisk')}</p>
        </motion.div>
        <motion.div
          className="p-3 rounded-xl glass-inner bg-mtu-gold-50/60 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/30 dark:border-mtu-gold-500/20 text-center"
          variants={{
            hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 },
            visible: {
              opacity: 1,
              scale: 1,
              transition: reducedMotion ? { duration: 0 } : { duration: 0.2 },
            },
          }}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            <AlertTriangle className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-mtu-gold-600 dark:text-mtu-gold-400">{totalWarning}</p>
          <p className="text-xs text-mtu-gold-500 dark:text-mtu-gold-400/70">{t('report.warning')}</p>
        </motion.div>
        <motion.div
          className="p-3 rounded-xl glass-inner bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/30 dark:border-mtu-orange-500/20 text-center"
          variants={{
            hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 },
            visible: {
              opacity: 1,
              scale: 1,
              transition: reducedMotion ? { duration: 0 } : { duration: 0.2 },
            },
          }}
        >
          <div className="flex items-center justify-center gap-1 mb-1">
            <AlertTriangle className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-mtu-orange-600 dark:text-mtu-orange-400">{totalCritical}</p>
          <p className="text-xs text-mtu-orange-500 dark:text-mtu-orange-400/70">{t('report.critical')}</p>
        </motion.div>
      </motion.div>

      {/* Course breakdown with progress bars */}
      <motion.div
        className="space-y-3"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: reducedMotion
              ? { duration: 0 }
              : { staggerChildren: 0.05, delayChildren: 0.2 },
          },
        }}
      >
        {data.map((course) => {
          const warningPercent = course.totalAtRisk > 0
            ? (course.warningCount / course.totalAtRisk) * 100
            : 0;
          const criticalPercent = course.totalAtRisk > 0
            ? (course.criticalCount / course.totalAtRisk) * 100
            : 0;

          return (
            <motion.div
              key={course.courseCode}
              variants={{
                hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: reducedMotion ? { duration: 0 } : { duration: 0.2 },
                },
              }}
              className="p-4 rounded-xl glass-inner border border-mtu-navy-200/20 dark:border-white/10"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                      course.criticalCount > 0
                        ? 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/20'
                        : 'bg-mtu-gold-100/80 dark:bg-mtu-gold-500/20'
                    )}
                  >
                    <BookOpen
                      className={cn(
                        'w-4 h-4',
                        course.criticalCount > 0
                          ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                          : 'text-mtu-gold-600 dark:text-mtu-gold-400'
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{course.courseCode}</p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">{course.courseName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {course.warningCount > 0 && (
                    <Badge variant="warning" size="xs">
                      {t('report.warningBadge', { count: String(course.warningCount) })}
                    </Badge>
                  )}
                  {course.criticalCount > 0 && (
                    <Badge variant="error" size="xs">
                      {t('report.criticalBadge', { count: String(course.criticalCount) })}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Risk distribution progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.riskDistribution')}</span>
                  <span className="text-mtu-navy-600 dark:text-mtu-navy-300 font-medium">{t('report.riskStudentsCount', { count: String(course.totalAtRisk) })}</span>
                </div>
                <div className="h-2 bg-mtu-navy-100/30 dark:bg-white/5 rounded-full overflow-hidden flex">
                  {course.criticalCount > 0 && (
                    <div
                      className="h-full bg-mtu-orange-500 rounded-l-full transition-all duration-500"
                      style={{ width: `${criticalPercent}%` }}
                    />
                  )}
                  {course.warningCount > 0 && (
                    <div
                      className={cn(
                        'h-full bg-mtu-gold-500 transition-all duration-500',
                        course.criticalCount === 0 && 'rounded-l-full',
                        'rounded-r-full'
                      )}
                      style={{ width: `${warningPercent}%` }}
                    />
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs">
                  {course.criticalCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-mtu-orange-500" />
                      <span className="text-mtu-orange-600 dark:text-mtu-orange-400">{t('report.criticalPercent', { percent: String(Math.round(criticalPercent)) })}</span>
                    </div>
                  )}
                  {course.warningCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-mtu-gold-500" />
                      <span className="text-mtu-gold-600 dark:text-mtu-gold-400">{t('report.warningPercent', { percent: String(Math.round(warningPercent)) })}</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {data.length > 5 && (
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 text-center">{t('report.moreCoursesCount', { count: String(data.length - 5) })}</p>
      )}
    </div>
  );
}
