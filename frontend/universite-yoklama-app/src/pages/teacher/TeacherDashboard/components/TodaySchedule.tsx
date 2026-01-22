'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, Users, Play, CheckCircle, Calendar } from 'lucide-react';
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
  // If status is provided from API, use it
  if (status && sessionStatusConfig[status]) {
    return {
      ...sessionStatusConfig[status],
      canStart: status === 'Upcoming' || status === 'InProgress',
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
      return { ...sessionStatusConfig.Upcoming, canStart: false };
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
  if (isLoading) {
    return (
      <GlassCard variant="default" padding="lg">
        <div aria-busy="true">
          <Skeleton variant="glass" height="24px" width="192px" className="mb-4 rounded" />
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
    <GlassCard variant="default" padding="lg">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">
          Bugünkü Programınız
        </h2>
        <Badge variant="glass" size="sm">
          {schedule.length} ders
        </Badge>
      </div>

      {schedule.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Program Boş"
          description="Bugün için planlanmış ders bulunmuyor."
        />
      ) : (
        <div className="space-y-3">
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
                    'p-4 rounded-xl bg-white/5 border transition-all duration-300',
                    item.hasActiveSession
                      ? 'border-mtu-turquoise-500/50 bg-mtu-turquoise-500/5'
                      : 'border-white/10 hover:border-mtu-turquoise-500/30'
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
                        <Badge variant="glass" size="xs">
                          {item.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                        </Badge>
                      </div>

                      <h3 className="font-semibold text-white truncate mb-2">
                        {item.courseName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-sm text-mtu-gray-400">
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
                          {item.studentCount} öğrenci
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
                          <CheckCircle className="w-4 h-4 mr-1" aria-hidden="true" />
                          Aktif
                        </Button>
                      ) : status.canStart ? (
                        <Button
                          variant="turquoise"
                          size="sm"
                          onClick={() => onStartSession(item.courseId)}
                        >
                          <Play className="w-4 h-4 mr-1" aria-hidden="true" />
                          Başlat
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
