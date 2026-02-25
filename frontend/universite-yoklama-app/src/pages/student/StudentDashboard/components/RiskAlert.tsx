'use client';

import { AlertTriangle, BookOpen, TrendingDown } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { cn } from '@/utils/cn';
import type { StudentRiskCourse } from '@/types/dashboard.types';

interface RiskAlertProps {
  readonly riskCourses: readonly StudentRiskCourse[];
}

const isCriticalOrExceeded = (level: string) =>
  level === 'Critical' || level === 'Exceeded';

const getRiskLabel = (level: string) => {
  if (level === 'Exceeded') return 'Aşıldı';
  if (level === 'Critical') return 'Kritik';
  return 'Uyarı';
};

export default function RiskAlert({ riskCourses }: Readonly<RiskAlertProps>) {
  if (riskCourses.length === 0) {
    return null;
  }

  const criticalCount = riskCourses.filter((c) => isCriticalOrExceeded(c.riskLevel)).length;
  const warningCount = riskCourses.filter((c) => c.riskLevel === 'Warning').length;

  return (
    <div role="alert" aria-live="assertive" aria-atomic="true">
      <GlassCard
        variant="colored"
        padding="lg"
        className={cn(
          criticalCount > 0
            ? 'bg-gradient-to-r from-mtu-orange-500/10 to-mtu-orange-600/5 border-mtu-orange-500/30'
            : 'bg-gradient-to-r from-mtu-gold-500/10 to-mtu-gold-600/5 border-mtu-gold-500/30'
        )}
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'p-3 rounded-xl shrink-0',
              criticalCount > 0 ? 'bg-mtu-orange-500/20' : 'bg-mtu-gold-500/20'
            )}
            aria-hidden="true"
          >
            <AlertTriangle
              className={cn(
                'w-6 h-6',
                criticalCount > 0
                  ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                  : 'text-mtu-gold-600 dark:text-mtu-gold-400'
              )}
            />
          </div>

          <div className="flex-1 min-w-0">
            <h3
              id="risk-alert-heading"
              className={cn(
                'text-lg font-bold mb-1',
                criticalCount > 0
                  ? 'text-mtu-orange-700 dark:text-mtu-orange-400'
                  : 'text-mtu-gold-700 dark:text-mtu-gold-400'
              )}
            >
              {criticalCount > 0 ? 'Kritik Devamsızlık Uyarısı!' : 'Devamsızlık Uyarısı'}
            </h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 mb-4">
              {criticalCount > 0 && (
                <span className="text-mtu-orange-600 dark:text-mtu-orange-400 font-semibold">{criticalCount} kritik</span>
              )}
              {criticalCount > 0 && warningCount > 0 && ' ve '}
              {warningCount > 0 && (
                <span className="text-mtu-gold-600 dark:text-mtu-gold-400 font-semibold">{warningCount} uyarı</span>
              )}{' '}
              durumunda dersin var. Devamsızlık limitine dikkat et!
            </p>

            <ul className="space-y-2" role="list" aria-labelledby="risk-alert-heading">
              {riskCourses.map((course) => (
                <li
                  key={course.courseId}
                  role="listitem"
                  className={cn(
                    'p-3 rounded-lg',
                    isCriticalOrExceeded(course.riskLevel)
                      ? 'bg-mtu-orange-100/50 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20'
                      : 'bg-mtu-gold-100/50 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20'
                  )}
                  aria-label={`${course.courseName}, ${getRiskLabel(course.riskLevel)}, ${course.remainingAbsences > 0 ? `${course.remainingAbsences} hak kaldı` : 'Limit aşıldı'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BookOpen
                        className={cn(
                          'w-4 h-4',
                          isCriticalOrExceeded(course.riskLevel)
                            ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                            : 'text-mtu-gold-600 dark:text-mtu-gold-400'
                        )}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-medium text-mtu-navy-900 dark:text-white text-sm">
                          {course.courseName}
                        </p>
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                          {course.courseCode} - {course.riskType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="flex items-center gap-1">
                          <TrendingDown
                            className={cn(
                              'w-3 h-3',
                              isCriticalOrExceeded(course.riskLevel)
                                ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                                : 'text-mtu-gold-600 dark:text-mtu-gold-400'
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              'text-sm font-bold',
                              isCriticalOrExceeded(course.riskLevel)
                                ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                                : 'text-mtu-gold-600 dark:text-mtu-gold-400'
                            )}
                          >
                            {course.currentAbsences}/{course.absenceLimit}
                          </span>
                        </div>
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                          {course.remainingAbsences > 0
                            ? `${course.remainingAbsences} hak kaldı`
                            : 'Limit aşıldı'}
                        </p>
                      </div>

                      <Badge
                        variant={isCriticalOrExceeded(course.riskLevel) ? 'error' : 'warning'}
                        size="xs"
                      >
                        {getRiskLabel(course.riskLevel)}
                      </Badge>
                    </div>
                  </div>

                  <ProgressBar
                    value={course.currentAbsences}
                    max={course.absenceLimit}
                    size="xs"
                    color={isCriticalOrExceeded(course.riskLevel) ? 'error' : 'warning'}
                    className="mt-2"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
