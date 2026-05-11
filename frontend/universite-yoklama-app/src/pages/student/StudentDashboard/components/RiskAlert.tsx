'use client';


import { AlertTriangle, XCircle, BookOpen, TrendingDown, Beaker } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import type { StudentRiskCourse } from '@/types/dashboard.types';

interface RiskAlertProps {
  readonly riskCourses: readonly StudentRiskCourse[];
}

const isExceeded = (level: string) => level === 'Exceeded';

const getRiskColors = (level: string) => {

  if (level === 'Exceeded') return {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-100/60 dark:bg-red-500/15',
    border: 'border-red-300/50 dark:border-red-500/25',
    ring: 'ring-1 ring-red-400/50',
    icon: 'text-red-600 dark:text-red-400',
    badge: 'error' as const,
    progress: 'error' as const,
  };
  if (level === 'Critical') return {
    text: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bg: 'bg-mtu-orange-100/60 dark:bg-mtu-orange-500/15',
    border: 'border-mtu-orange-300/50 dark:border-mtu-orange-500/25',
    ring: '',
    icon: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    badge: 'error' as const,
    progress: 'error' as const,
  };
  return {
    text: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    bg: 'bg-mtu-gold-100/60 dark:bg-mtu-gold-500/15',
    border: 'border-mtu-gold-300/50 dark:border-mtu-gold-500/25',
    ring: '',
    icon: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    badge: 'warning' as const,
    progress: 'warning' as const,
  };
};

export default function RiskAlert({ riskCourses }: Readonly<RiskAlertProps>) {
  const { t } = useTranslation();

  if (riskCourses.length === 0) {
    return null;
  }

  const getRiskLabel = (level: string) => {
    if (level === 'Exceeded') return t('risk.exceeded');
    if (level === 'Critical') return t('risk.critical');
    return t('risk.attention');
  };

  const exceededCount = riskCourses.filter((c) => isExceeded(c.riskLevel)).length;
  const criticalCount = riskCourses.filter((c) => c.riskLevel === 'Critical').length;
  const warningCount = riskCourses.filter((c) => c.riskLevel === 'Warning').length;

  const hasExceeded = exceededCount > 0;
  const hasCritical = criticalCount > 0;

  const cardGradient = hasExceeded
    ? 'bg-gradient-to-r from-red-500/15 to-red-600/5 border border-red-500/40'
    : hasCritical
      ? 'bg-gradient-to-r from-mtu-orange-500/15 to-mtu-orange-600/5 border border-mtu-orange-500/40'
      : 'bg-gradient-to-r from-mtu-gold-500/15 to-mtu-gold-600/5 border border-mtu-gold-500/40';

  const iconBg = hasExceeded
    ? 'bg-red-500/25 border border-red-400/30'
    : hasCritical
      ? 'bg-mtu-orange-500/25 border border-mtu-orange-400/30'
      : 'bg-mtu-gold-500/25 border border-mtu-gold-400/30';

  const iconColor = hasExceeded
    ? 'text-red-600 dark:text-red-400'
    : hasCritical
      ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
      : 'text-mtu-gold-600 dark:text-mtu-gold-400';

  const headingColor = hasExceeded
    ? 'text-red-700 dark:text-red-400'
    : hasCritical
      ? 'text-mtu-orange-700 dark:text-mtu-orange-400'
      : 'text-mtu-gold-700 dark:text-mtu-gold-400';

  const AlertIcon = hasExceeded ? XCircle : AlertTriangle;

  return (
    <div role="alert" aria-live="assertive" aria-atomic="true">
      <GlassCard
        variant="colored"
        padding="lg"
        className={cn(cardGradient)}
      >
        <div className="flex items-start gap-4">
          <div
            className={cn('p-3 rounded-xl shrink-0', iconBg)}
            aria-hidden="true"
          >
            <AlertIcon className={cn('w-6 h-6', iconColor)} />
          </div>

          <div className="flex-1 min-w-0">
            <h3
              id="risk-alert-heading"
              className={cn('text-lg font-bold mb-1', headingColor)}
            >
              {hasExceeded
                ? t('risk.exceededCourses')
                : hasCritical
                  ? t('risk.criticalLimit')
                  : t('risk.warningTitle')}
            </h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 mb-4">
              {exceededCount > 0 && (
                <span className="text-red-600 dark:text-red-400 font-semibold">{t('risk.failedCount', { count: exceededCount })}</span>
              )}
              {exceededCount > 0 && (criticalCount > 0 || warningCount > 0) && ', '}
              {criticalCount > 0 && (
                <span className="text-mtu-orange-600 dark:text-mtu-orange-400 font-semibold">{t('risk.criticalCount', { count: criticalCount })}</span>
              )}
              {criticalCount > 0 && warningCount > 0 && ' ' + t('common.and') + ' '}
              {warningCount > 0 && (
                <span className="text-mtu-gold-600 dark:text-mtu-gold-400 font-semibold">{t('risk.warningCount', { count: warningCount })}</span>
              )}
              {' '}{t('risk.statusSuffix')}
              {hasExceeded
                ? ' ' + t('risk.contactAdvisor')
                : ' ' + t('risk.watchLimit')}
            </p>

            <ul className="space-y-2" role="list" aria-labelledby="risk-alert-heading">
              {riskCourses.map((course) => {

                const colors = getRiskColors(course.riskLevel);
                const isLab = course.riskType !== 'Theoretical';
                const exceeded = isExceeded(course.riskLevel);

                return (
                  <li
                    key={`${course.courseId}-${course.riskType}`}
                    role="listitem"
                    className={cn(
                      'p-3 rounded-xl transition-all',
                      colors.bg,
                      `border ${colors.border}`,
                      exceeded && colors.ring
                    )}
                    aria-label={`${course.courseName}, ${getRiskLabel(course.riskLevel)}, ${course.remainingAbsences > 0 ? t('risk.remainingAriaLabel', { count: course.remainingAbsences }) : t('risk.limitExceededAriaLabel')}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-3">
                        {isLab ? (
                          <Beaker
                            className={cn('w-4 h-4 shrink-0', colors.icon)}
                            aria-hidden="true"
                          />
                        ) : (
                          <BookOpen
                            className={cn('w-4 h-4 shrink-0', colors.icon)}
                            aria-hidden="true"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-mtu-navy-900 dark:text-white text-sm">
                            {course.courseName}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{course.courseCode}</span>
                            <span className="text-mtu-gray-300 dark:text-mtu-gray-600">·</span>
                            {isLab ? (
                              <span className="inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full bg-mtu-orange-100 text-mtu-orange-700 border border-mtu-orange-200 dark:bg-mtu-orange-500/20 dark:text-mtu-orange-300 dark:border-mtu-orange-500/30">
                                <Beaker className="w-2.5 h-2.5" aria-hidden="true" />
                                {t('risk.practical')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded-full bg-mtu-navy-100 text-mtu-navy-700 border border-mtu-navy-200 dark:bg-mtu-navy-700/50 dark:text-mtu-navy-200 dark:border-mtu-navy-600/50">
                                <BookOpen className="w-2.5 h-2.5" aria-hidden="true" />
                                {t('risk.theoretical')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <TrendingDown
                              className={cn('w-3 h-3', colors.icon)}
                              aria-hidden="true"
                            />
                            <span className={cn('font-black text-base', colors.text)}>
                              {course.currentAbsences}
                            </span>
                            <span className={cn('text-sm font-semibold opacity-70', colors.text)}>
                              /{course.absenceLimit}
                            </span>
                          </div>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                            {exceeded
                              ? t('risk.failed')
                              : course.remainingAbsences > 0
                                ? t('risk.remainingRights', { count: course.remainingAbsences })
                                : t('risk.noRights')}
                          </p>
                        </div>

                        <Badge
                          variant={colors.badge}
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
                      color={colors.progress}
                      className="mt-2"
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

