'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, UserX, BookOpen, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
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
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-400" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">Riskli Öğrenci Yok</h3>
        <p className="text-mtu-gray-400 text-center">
          Tüm derslerinizde öğrenciler iyi durumda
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
          className="p-3 rounded-xl bg-white/5 border border-white/10 text-center"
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
            <UserX className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-white">{totalAtRisk}</p>
          <p className="text-xs text-mtu-gray-500">Toplam Riskli</p>
        </motion.div>
        <motion.div
          className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center"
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
            <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-amber-400">{totalWarning}</p>
          <p className="text-xs text-amber-400/70">Uyarı</p>
        </motion.div>
        <motion.div
          className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center"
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
            <AlertTriangle className="w-4 h-4 text-red-400" aria-hidden="true" />
          </div>
          <p className="text-xl font-bold text-red-400">{totalCritical}</p>
          <p className="text-xs text-red-400/70">Kritik</p>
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
              className="p-4 rounded-xl bg-white/5 border border-white/10"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                      course.criticalCount > 0 ? 'bg-red-500/20' : 'bg-amber-500/20'
                    )}
                  >
                    <BookOpen
                      className={cn(
                        'w-4 h-4',
                        course.criticalCount > 0 ? 'text-red-400' : 'text-amber-400'
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{course.courseCode}</p>
                    <p className="text-xs text-mtu-gray-400 truncate">{course.courseName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {course.warningCount > 0 && (
                    <Badge variant="warning" size="xs">
                      {course.warningCount} uyarı
                    </Badge>
                  )}
                  {course.criticalCount > 0 && (
                    <Badge variant="error" size="xs">
                      {course.criticalCount} kritik
                    </Badge>
                  )}
                </div>
              </div>

              {/* Risk distribution progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-mtu-gray-400">Risk dağılımı</span>
                  <span className="text-mtu-gray-300 font-medium">{course.totalAtRisk} öğrenci</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden flex">
                  {course.criticalCount > 0 && (
                    <div
                      className="h-full bg-red-500 rounded-l-full transition-all duration-500"
                      style={{ width: `${criticalPercent}%` }}
                    />
                  )}
                  {course.warningCount > 0 && (
                    <div
                      className={cn(
                        'h-full bg-amber-500 transition-all duration-500',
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
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-red-400">Kritik %{Math.round(criticalPercent)}</span>
                    </div>
                  )}
                  {course.warningCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-amber-500" />
                      <span className="text-amber-400">Uyarı %{Math.round(warningPercent)}</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {data.length > 5 && (
        <p className="text-xs text-mtu-gray-500 text-center">ve {data.length - 5} ders daha...</p>
      )}
    </div>
  );
}
