'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, Users, Calendar } from 'lucide-react';
import { parse, isBefore, isAfter, isWithinInterval } from 'date-fns';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { EmptyState } from '@/components/molecules/EmptyState';
import { cn } from '@/utils/cn';
import type { TodayScheduleItem } from '../types';
import { sessionStatusConfig } from '../types';

interface TodayScheduleProps {
  readonly schedule: readonly TodayScheduleItem[];
  readonly onStartSession: (courseId: number, classroomId?: number) => void;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

const getSessionStatus = (startTime: string, endTime: string, hasActiveSession: boolean, status: TodayScheduleItem['status']) => {
  
  // Time-based canStart check — 30 minutes before session start
  const computeCanStart = (statusVal: string): boolean => {
  
    if (statusVal === 'InProgress') return true;
    if (statusVal !== 'Upcoming') return false;
    try {
      const now = new Date();
      const start = parse(startTime, 'HH:mm:ss', now);
      const minutesUntilStart = (start.getTime() - now.getTime()) / 60000;
      return minutesUntilStart <= 30;
    } catch {
      return false;
    }
  };

  // If status is provided from API, use it
  if (status && sessionStatusConfig[status]) {
    return {
      ...sessionStatusConfig[status],
      canStart: computeCanStart(status),
    };
  }

  // Fallback to time-based calculation
  const now = new Date();
  try {
    const start = parse(startTime, 'HH:mm:ss', now);
    const end = parse(endTime, 'HH:mm:ss', now);

    if (hasActiveSession) {
      return { ...sessionStatusConfig.Active, canStart: false };
    }
    if (isBefore(now, start)) {
      const minutesUntilStart = (start.getTime() - now.getTime()) / 60000;
      return { ...sessionStatusConfig.Upcoming, canStart: minutesUntilStart <= 30 };
    }
    if (isWithinInterval(now, { start, end })) {
      return { ...sessionStatusConfig.InProgress, canStart: true };
    }
    if (isAfter(now, end)) {
      return { ...sessionStatusConfig.Completed, canStart: false };
    }
  } catch {
    // If parsing fails, return default
  }

  return { ...sessionStatusConfig.Upcoming, canStart: false };
};

export default function TodaySchedule({
  schedule,
  onStartSession,
  isLoading,
  reducedMotion = false,
}: Readonly<TodayScheduleProps>) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="24px" width="192px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="card" height="96px" className="rounded-xl" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Calendar className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            {t('dashboard.teacherScheduleTitle')}
          </h2>
        </div>
        <Badge variant="default" size="sm">
          {t('dashboard.lessonsCount', { count: schedule.length })}
        </Badge>
      </div>

      {schedule.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={t('dashboard.scheduleEmpty')}
          description={t('dashboard.noScheduleToday')}
        />
      ) : (
        <div className="space-y-3 max-h-64 lg:max-h-80 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-mtu-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full">
          <AnimatePresence>
            {schedule.map((item, index) => {
  
              const status = getSessionStatus(item.startTime, item.endTime, item.hasActiveSession, item.status);

              return (
                <motion.div
                  key={`${item.courseId}-${index}`}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                  transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                  className={cn(
                    'p-4 rounded-xl transition-all duration-300',
                    item.hasActiveSession
                      ? 'glass-inner border-l-3 border-l-mtu-turquoise-500! bg-mtu-turquoise-50/30! dark:bg-mtu-turquoise-500/10! shadow-[0_0_20px_rgba(18,167,205,0.12)] dark:shadow-[0_0_20px_rgba(18,167,205,0.15)]'
                      : 'glass-inner bg-mtu-navy-50/30 dark:bg-mtu-navy-800/20 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/8 hover:shadow-[0_4px_20px_rgba(38,47,89,0.08)] hover:-translate-y-0.5 dark:hover:border-mtu-turquoise-500/15'
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge variant="outline" size="xs">
                          {item.courseCode}
                        </Badge>
                        <Badge
                          variant={item.hasActiveSession ? 'success' : status.canStart ? 'warning' : 'default'}
                          size="xs"
                          dot={status.dotPulse}
                          dotPulse={status.dotPulse}
                        >
                          {status.label}
                        </Badge>
                        <Badge
                          variant={item.sessionType === 'Theoretical' ? 'primary' : item.sessionType === 'Extra' ? 'warning' : 'error'}
                          size="xs"
                        >
                          {item.sessionType === 'Theoretical' ? t('attendance.theoretical') : item.sessionType === 'Extra' ? t('attendance.extra') : t('attendance.practical')}
                        </Badge>
                      </div>

                      <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate mb-2">
                        {item.courseName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {item.startTime.slice(0, 5)} - {item.endTime.slice(0, 5)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          {item.classroomName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('dashboard.studentsCount', { count: item.studentCount })}
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="shrink-0">
                      {item.hasActiveSession ? (
                        <Button
                          variant="success"
                          size="sm"
                        >
                          {t('attendance.activeSession')}
                        </Button>
                      ) : status.canStart ? (
                        <Button
                          variant="turquoise"
                          size="sm"
                          onClick={() => onStartSession(item.courseId)}
                        >
                          {t('attendance.startBtn')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </GlassCard>
  );
}
