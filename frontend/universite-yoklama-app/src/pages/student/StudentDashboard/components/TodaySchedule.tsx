'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, User, Play, CheckCircle, Calendar, BookOpen, Beaker } from 'lucide-react';
import { parse, isAfter, isBefore } from 'date-fns';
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

const getSessionStatus = (
  startTime: string,
  endTime: string,
  hasActiveSession: boolean,
  alreadyAttended?: boolean
) => {
  const now = new Date();
  const today = new Date().toDateString();
  const start = parse(startTime, 'HH:mm:ss', new Date(today));
  const end = parse(endTime, 'HH:mm:ss', new Date(today));

  if (alreadyAttended) {
    return { label: 'Katıldın', variant: 'success' as const, icon: CheckCircle };
  }
  if (hasActiveSession) {
    return { label: 'Aktif', variant: 'warning' as const, icon: Play };
  }
  if (isBefore(now, start)) {
    return { label: 'Yaklaşan', variant: 'info' as const, icon: Clock };
  }
  if (isAfter(now, end)) {
    return { label: 'Tamamlandı', variant: 'default' as const, icon: CheckCircle };
  }
  return { label: 'Devam Ediyor', variant: 'primary' as const, icon: Play };
};

function ScheduleSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Program yükleniyor">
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

function EmptySchedule() {
  return (
    <div className="text-center py-8" role="status">
      <div
        className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center"
        aria-hidden="true"
      >
        <Calendar className="w-8 h-8 text-mtu-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
        Bugün Ders Yok
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        Bugün için planlanmış ders bulunmuyor
      </p>
    </div>
  );
}

export default function TodaySchedule({ schedule, isLoading }: Readonly<TodayScheduleProps>) {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  // Render content based on state
  const renderContent = () => {
    if (isLoading) {
      return <ScheduleSkeleton />;
    }

    if (schedule.length === 0) {
      return <EmptySchedule />;
    }

    return (
      <div className="space-y-3" aria-labelledby="today-schedule-heading">
        <AnimatePresence>
          {schedule.map((item, index) => {
            const status = getSessionStatus(
              item.startTime,
              item.endTime,
              item.hasActiveSession,
              item.alreadyAttended
            );
            const StatusIcon = status.icon;

            return (
              <motion.article
                key={item.courseId}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                className={cn(
                  'p-4 rounded-xl transition-all duration-300 group',
                  item.hasActiveSession
                    ? 'bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm'
                    : 'bg-mtu-navy-50/30 dark:bg-mtu-navy-800/20 border border-mtu-navy-100/50 dark:border-white/5 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/8'
                )}
                aria-label={`${item.courseName}, ${status.label}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="outline" size="xs">
                        {item.courseCode}
                      </Badge>
                      <Badge variant={item.sessionType === 'Theoretical' ? 'primary' : 'warning'} size="xs">
                        {item.sessionType === 'Theoretical' ? (
                          <><BookOpen className="w-3 h-3 mr-1" aria-hidden="true" />Teorik</>
                        ) : (
                          <><Beaker className="w-3 h-3 mr-1" aria-hidden="true" />Uygulama</>
                        )}
                      </Badge>
                      <Badge variant={status.variant} size="xs">
                        <StatusIcon className="w-3 h-3 mr-1" aria-hidden="true" />
                        {status.label}
                      </Badge>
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
                      aria-label={`${item.courseName} için QR kodu tara`}
                    >
                      QR Tara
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
    <GlassCard variant="light" padding="lg" hover="none" className="border border-mtu-turquoise-200/20 dark:border-mtu-turquoise-500/10">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Calendar className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h2
            id="today-schedule-heading"
            className="text-lg font-semibold text-mtu-navy-900 dark:text-white"
          >
            Bugünkü Programın
          </h2>
        </div>
        <Badge variant="primary" size="sm" aria-label={`${schedule.length} ders`}>
          {schedule.length} ders
        </Badge>
      </div>

      {renderContent()}
    </GlassCard>
  );
}
