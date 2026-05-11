'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, User, Play, CheckCircle, Calendar, BookOpen, Beaker, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { TodayScheduleItem } from '../types';

interface TodayScheduleProps {
  readonly schedule: readonly TodayScheduleItem[];
  readonly isLoading?: boolean;
}

const getSessionStatus = (item: TodayScheduleItem, t: (key: string) => string) => {
  switch (item.status) {
    case 'Attended':
      return { label: t('attendance.statusAttended'), variant: 'success' as const, icon: CheckCircle };
    case 'Pending':
      return { label: t('attendance.statusPending'), variant: 'warning' as const, icon: Clock };
    case 'Active':
      return { label: t('attendance.statusActive'), variant: 'warning' as const, icon: Play };
    case 'Upcoming':
      return { label: t('attendance.statusUpcoming'), variant: 'info' as const, icon: Clock };
    case 'InProgress':
      return { label: t('attendance.statusInProgress'), variant: 'info' as const, icon: Clock };
    case 'Completed':
    default:
      return { label: t('exam.completed'), variant: 'default' as const, icon: CheckCircle };
  }
};

function ScheduleSkeleton({ loadingLabel }: { loadingLabel: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={loadingLabel}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-mtu-gray-100 dark:bg-mtu-navy-800/50 animate-pulse"
          aria-hidden="true"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
                <div className="h-5 w-12 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
              </div>
              <div className="h-5 w-48 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
              <div className="flex gap-4">
                <div className="h-4 w-24 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
                <div className="h-4 w-20 rounded bg-mtu-gray-200 dark:bg-mtu-navy-700" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptySchedule({ emptyTitle, emptyDesc }: { emptyTitle: string; emptyDesc: string }) {
  return (
    <div className="text-center py-8" role="status">
      <div
        className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-navy-800 flex items-center justify-center"
        aria-hidden="true"
      >
        <Calendar className="w-8 h-8 text-mtu-turquoise-400 dark:text-mtu-turquoise-400" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
        {emptyTitle}
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        {emptyDesc}
      </p>
    </div>
  );
}

export default function TodaySchedule({ schedule, isLoading }: Readonly<TodayScheduleProps>) {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();

  const renderContent = () => {

    if (isLoading) {
      return <ScheduleSkeleton loadingLabel={t('attendance.loadingSessionsAria')} />;
    }

    if (schedule.length === 0) {
      return <EmptySchedule emptyTitle={t('dashboard.scheduleEmpty')} emptyDesc={t('dashboard.noScheduleToday')} />;
    }

    return (
      <div className="space-y-3" aria-labelledby="today-schedule-heading">
        <AnimatePresence>
          {schedule.map((item, index) => {

            const status = getSessionStatus(item, t);
            const StatusIcon = status.icon;
            const isLab = item.sessionType !== 'Theoretical';

            return (
              <motion.article
                key={item.courseId}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                className={cn(
                  'p-4 rounded-xl transition-all duration-300 group border-l-2',
                  item.hasActiveSession
                    ? 'bg-mtu-turquoise-50/70 dark:bg-mtu-turquoise-500/15 border border-mtu-turquoise-300/60 dark:border-mtu-turquoise-500/30 border-l-mtu-turquoise-500 shadow-sm glow-turquoise'
                    : isLab
                      ? 'bg-mtu-orange-50/50 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20 border-l-mtu-orange-400 hover:bg-mtu-orange-50/70 dark:hover:bg-mtu-orange-500/15'
                      : 'bg-mtu-navy-50/50 dark:bg-mtu-navy-700/20 border border-mtu-navy-200/40 dark:border-mtu-navy-600/30 border-l-mtu-navy-400 hover:bg-mtu-navy-50/70 dark:hover:bg-mtu-navy-700/30'
                )}
                aria-label={`${item.courseName}, ${status.label}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge
                        variant="outline"
                        size="xs"
                        className={cn(
                          isLab
                            ? 'border-mtu-orange-300 text-mtu-orange-700 bg-mtu-orange-50 dark:border-mtu-orange-500/50 dark:text-mtu-orange-300 dark:bg-transparent'
                            : 'border-mtu-navy-300 text-mtu-navy-700 bg-mtu-navy-50 dark:border-mtu-navy-500/50 dark:text-mtu-navy-300 dark:bg-transparent'
                        )}
                      >
                        {item.courseCode}
                      </Badge>
                      {isLab ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-mtu-orange-100 text-mtu-orange-700 border border-mtu-orange-200 dark:bg-mtu-orange-500/20 dark:text-mtu-orange-300 dark:border-mtu-orange-500/30">
                          <Beaker className="w-3 h-3" aria-hidden="true" />
                          {t('attendance.practical')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-mtu-navy-100 text-mtu-navy-700 border border-mtu-navy-200 dark:bg-mtu-navy-700/50 dark:text-mtu-navy-200 dark:border-mtu-navy-600/50">
                          <BookOpen className="w-3 h-3" aria-hidden="true" />
                          {t('attendance.theoretical')}
                        </span>
                      )}
                      <Badge variant={status.variant} size="xs">
                        <StatusIcon className="w-3 h-3 mr-1" aria-hidden="true" />
                        {status.label}
                      </Badge>
                      {item.blockSize && item.blockSize > 1 && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r from-mtu-turquoise-500 to-mtu-navy-600 text-white border-0 shadow-sm"
                          title={`Blok ders — tek QR ile ${item.blockSize} oturum sayılır`}
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                          BLOK • {item.blockSize}
                        </span>
                      )}
                    </div>

                    <p className="font-semibold text-mtu-navy-900 dark:text-white truncate m-0">
                      {item.courseName}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <time dateTime={`T${item.startTime}`}>{item.startTime.slice(0, 5)}</time>
                        {' - '}
                        <time dateTime={`T${item.endTime}`}>{item.endTime.slice(0, 5)}</time>
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.classroomName}
                      </span>
                      {item.teacherName && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" aria-hidden="true" />
                          {item.teacherName}
                        </span>
                      )}
                    </div>
                  </div>

                  {item.hasActiveSession && !item.alreadyAttended && (
                    <Button
                      variant="turquoise"
                      size="sm"
                      onClick={() =>
                        navigate('/student/qr-scanner', {
                          state: { sessionId: item.activeSessionId },
                        })
                      }
                      className="shrink-0"
                      aria-label={t('attendance.scanQRForCourse', { courseName: item.courseName })}
                    >
                      {t('attendance.scanQR')}
                    </Button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <GlassCard variant="default" padding="none" hover="none" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15 overflow-hidden">
      {}
      <div className="px-6 py-4 bg-gradient-to-r from-mtu-turquoise-500/15 via-mtu-navy-500/10 to-transparent dark:from-mtu-turquoise-500/25 dark:via-mtu-navy-600/20 dark:to-transparent border-b border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/15">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-turquoise-400/30 to-mtu-navy-500/20 dark:from-mtu-turquoise-500/30 dark:to-mtu-navy-600/20 border border-mtu-turquoise-300/30 dark:border-mtu-turquoise-500/20">
              <Calendar className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h2
              id="today-schedule-heading"
              className="text-lg font-semibold text-mtu-navy-900 dark:text-white"
            >
              {t('dashboard.studentScheduleTitle')}
            </h2>
          </div>
          {schedule.length > 0 ? (
            <Badge variant="primary" size="sm" aria-label={t('dashboard.lessonsCount', { count: schedule.length })}>
              {t('dashboard.lessonsCount', { count: schedule.length })}
            </Badge>
          ) : (
            <Badge variant="glass" size="sm" className="bg-mtu-turquoise-100/60 text-mtu-turquoise-600 border-mtu-turquoise-200/50 dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-400 dark:border-mtu-turquoise-500/30">
              {t('attendance.noSessions')}
            </Badge>
          )}
        </div>
      </div>

      {}
      <div className={cn("p-6", schedule.length === 0 && !isLoading && "bg-mtu-turquoise-50/40 dark:bg-transparent")}>
        {renderContent()}
      </div>
    </GlassCard>
  );
}

