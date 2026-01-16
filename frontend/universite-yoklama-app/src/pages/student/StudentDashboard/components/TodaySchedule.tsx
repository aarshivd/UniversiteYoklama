'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, User, Play, CheckCircle, Calendar } from 'lucide-react';
import { parse, isAfter, isBefore } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import type { TodayScheduleItem } from '../types';

interface TodayScheduleProps {
  schedule: TodayScheduleItem[];
  isLoading?: boolean;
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
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-mtu-gray-100 dark:bg-mtu-navy-800/50 animate-pulse"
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
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center">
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

export default function TodaySchedule({ schedule, isLoading }: TodayScheduleProps) {
  const navigate = useNavigate();

  return (
    <GlassCard variant="default" padding="lg" hover="none">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white">
          Bugünkü Programın
        </h2>
        <Badge variant="soft" size="sm">
          {schedule.length} ders
        </Badge>
      </div>

      {isLoading ? (
        <ScheduleSkeleton />
      ) : schedule.length === 0 ? (
        <EmptySchedule />
      ) : (
        <div className="space-y-3">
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
                <motion.div
                  key={item.courseId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 rounded-xl bg-white/5 dark:bg-mtu-navy-800/50
                             border border-white/10 hover:border-mtu-turquoise-500/30
                             transition-all duration-300 group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" size="xs">
                          {item.courseCode}
                        </Badge>
                        <Badge variant={status.variant} size="xs">
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.label}
                        </Badge>
                      </div>

                      <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                        {item.courseName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {item.startTime.slice(0, 5)} - {item.endTime.slice(0, 5)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {item.classroomName}
                        </span>
                        {item.teacherName && (
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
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
                      >
                        QR Tara
                      </Button>
                    )}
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
