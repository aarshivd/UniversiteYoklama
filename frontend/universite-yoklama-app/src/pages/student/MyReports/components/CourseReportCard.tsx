'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, XCircle, CheckCircle, BookOpen, Beaker } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import type { StudentCourseReport } from '../types';
import { getStatusConfig } from '../types';

interface CourseReportCardProps {
  course: StudentCourseReport;
}

const ProgressBar = ({ value, color }: { value: number; color: string }) => (
  <div className="h-2.5 bg-mtu-navy-100/60 dark:bg-white/10 rounded-full overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(value, 100)}%` }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`h-full rounded-full ${color}`}
    />
  </div>
);

const getProgressColor = (rate: number): string => {
  if (rate >= 80) return 'bg-mtu-turquoise-500';
  if (rate >= 60) return 'bg-mtu-gold-500';
  return 'bg-mtu-orange-500';
};

const getRateColor = (rate: number): string => {
  if (rate >= 80) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (rate >= 60) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

const getRemainingBg = (remaining: number): string => {
  if (remaining <= 0) return 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/15 px-2 py-0.5 rounded-md';
  if (remaining <= 2) return 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/15 px-2 py-0.5 rounded-md';
  return '';
};

const getRemainingColor = (remaining: number): string => {
  if (remaining <= 0) return 'text-mtu-orange-600 dark:text-mtu-orange-400 font-bold';
  if (remaining <= 2) return 'text-mtu-orange-600 dark:text-mtu-orange-400 font-semibold';
  return 'text-mtu-gray-500 dark:text-mtu-gray-400';
};

const getCourseTypeBadge = (courseType: string, t: ReturnType<typeof useTranslation>['t']) => {
  switch (courseType) {
    case 'Theoretical':
      return { variant: 'primary' as const, label: t('attendance.theoretical'), icon: BookOpen };
    case 'Practical':
      return { variant: 'warning' as const, label: t('attendance.practical'), icon: Beaker };
    default:
      return { variant: 'info' as const, label: t('attendance.extra'), icon: BookOpen };
  }
};

export default function CourseReportCard({ course }: Readonly<CourseReportCardProps>) {
  const { t } = useTranslation();
  const statusCfg = getStatusConfig(course.status);
  const courseTypeBadge = getCourseTypeBadge(course.courseType, t);
  const CourseTypeIcon = courseTypeBadge.icon;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <GlassCard variant="default" padding="none" hover="glow" className={`border-l-4 ${statusCfg.cardBorderColor}`}>
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant={courseTypeBadge.variant} size="xs" className="flex items-center gap-1">
                  <CourseTypeIcon className="w-3 h-3" />
                  {course.courseCode}
                </Badge>
                {course.status === 'Risk' && (
                  <Badge variant="warning" size="xs" className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {t('dashboard.needsAttention')}
                  </Badge>
                )}
                {course.status === 'Devamsız' && (
                  <Badge variant="error" size="xs" className="flex items-center gap-1">
                    <XCircle className="w-3 h-3" />
                    {t('report.failed')}
                  </Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-mtu-navy-900 dark:text-white truncate">
                {course.courseName}
              </h3>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                {course.teacherName}
              </p>
            </div>

            {/* Overall Rate */}
            <div className="text-right shrink-0">
              <div className={cn(
                'inline-flex flex-col items-center px-3 py-1.5 rounded-xl',
                course.attendancePercentage >= 80
                  ? 'bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20'
                  : course.attendancePercentage >= 60
                    ? 'bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/40 dark:border-mtu-gold-500/20'
                    : 'bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/40 dark:border-mtu-orange-500/20'
              )}>
                <div className={`text-2xl font-bold ${getRateColor(course.attendancePercentage)}`}>
                  %{course.attendancePercentage.toFixed(0)}
                </div>
                <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                  {course.attendedSessions}/{course.totalSessions}
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Details */}
          <div className="space-y-4">
            {/* Theoretical */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t('attendance.theoretical')}</span>
                </div>
                <span className={`text-xs font-medium ${getRateColor(course.theoreticalAttendancePercentage)}`}>
                  {course.attendedTheoreticalSessions}/{course.totalTheoreticalSessions} (%{course.theoreticalAttendancePercentage.toFixed(0)})
                </span>
              </div>
              <ProgressBar
                value={course.theoreticalAttendancePercentage}
                color={getProgressColor(course.theoreticalAttendancePercentage)}
              />
              {course.theoreticalAbsenceLimit != null && (
                <div className="flex justify-between items-center mt-1.5 text-xs">
                  <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.remainingRights', { count: '' })}</span>
                  <span className={`${getRemainingBg(course.remainingTheoreticalAbsences)} ${getRemainingColor(course.remainingTheoreticalAbsences)}`}>
                    {course.remainingTheoreticalAbsences <= 0 ? t('risk.noRights') : `${course.remainingTheoreticalAbsences} ${t('attendance.absent')}`}
                  </span>
                </div>
              )}
            </div>

            {/* Practical */}
            {course.totalPracticalSessions > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-mtu-orange-600 dark:text-mtu-orange-400">
                    <Beaker className="w-3.5 h-3.5" />
                    <span>{t('attendance.practical')}</span>
                  </div>
                  <span className={`text-xs font-medium ${getRateColor(course.practicalAttendancePercentage)}`}>
                    {course.attendedPracticalSessions}/{course.totalPracticalSessions} (%{course.practicalAttendancePercentage.toFixed(0)})
                  </span>
                </div>
                <ProgressBar
                  value={course.practicalAttendancePercentage}
                  color={getProgressColor(course.practicalAttendancePercentage)}
                />
                {course.practicalAbsenceLimit != null && (
                  <div className="flex justify-between items-center mt-1.5 text-xs">
                    <span className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.remainingRights', { count: '' })}</span>
                    <span className={`${getRemainingBg(course.remainingPracticalAbsences)} ${getRemainingColor(course.remainingPracticalAbsences)}`}>
                      {course.remainingPracticalAbsences <= 0 ? t('risk.noRights') : `${course.remainingPracticalAbsences} ${t('attendance.absent')}`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Status Banner */}
          <div className="mt-4 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
            {course.status === 'Devamsız' ? (
              <div className={`flex items-start gap-2.5 p-3 rounded-xl ${statusCfg.bgColor} ${statusCfg.borderColor} border`}>
                <XCircle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-mtu-orange-700 dark:text-mtu-orange-400">
                    {statusCfg.label}: {t('report.failedStatus')}
                  </p>
                  <p className="text-xs text-mtu-orange-600/80 dark:text-mtu-orange-400/70 mt-0.5">
                    {statusCfg.description}
                  </p>
                </div>
              </div>
            ) : course.status === 'Risk' ? (
              <div className={`flex items-start gap-2.5 p-3 rounded-xl ${statusCfg.bgColor} ${statusCfg.borderColor} border`}>
                <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-mtu-gold-700 dark:text-mtu-gold-400">
                    {statusCfg.label} {statusCfg.description}
                  </p>
                  <p className="text-xs text-mtu-gold-600/80 dark:text-mtu-gold-400/70 mt-0.5">
                    {t('report.attendanceWarning')}
                  </p>
                </div>
              </div>
            ) : (
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${statusCfg.bgColor} ${statusCfg.borderColor} border`}>
                <CheckCircle className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                <span className={`text-xs font-medium ${statusCfg.color}`}>
                  {statusCfg.label} — {statusCfg.description}
                </span>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
