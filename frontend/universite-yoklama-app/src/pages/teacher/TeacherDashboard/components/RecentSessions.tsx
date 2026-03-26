'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import { Clock, ChevronRight, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { cn } from '@/utils/cn';
import type { RecentSession } from '@/types/dashboard.types';

interface RecentSessionsProps {
  readonly sessions: readonly RecentSession[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

// Tüm göstergelerde altın→turkuaz→lacivert gradyanı kullan
const getAttendanceColor = (): 'gradient' => 'gradient';

const formatSessionTime = (startTime: string, endTime: string): string => {
  
  try {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const dateStr = start.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    const startStr = start.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const endStr = end.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    return `${dateStr} ${startStr}-${endStr}`;
  } catch {
    return '';
  }
};

export default function RecentSessions({
  sessions,
  isLoading,
  reducedMotion = false,
}: Readonly<RecentSessionsProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="20px" width="140px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="card" height="56px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Clock className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Son Oturumlar</h3>
          {sessions.length > 0 && (
            <Badge variant="default" size="xs">{sessions.length}</Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/teacher/sessions')}
          className="text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
        >
          Tümü
          <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
        </Button>
      </div>

      {sessions.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
            <Clock className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Henüz oturum geçmişi yok</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.slice(0, 5).map((session, index) => (
            <motion.div
              key={session.sessionId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className={cn(
                "p-3 rounded-xl glass-inner border-l-3",
                session.attendanceRate >= 80
                  ? 'border-l-mtu-turquoise-400 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5'
                  : session.attendanceRate >= 60
                    ? 'border-l-mtu-gold-400 bg-mtu-gold-50/40 dark:bg-mtu-gold-500/5'
                    : 'border-l-mtu-orange-400 bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5'
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="outline" size="xs">{session.courseCode}</Badge>
                  <span className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                    {session.courseName}
                  </span>
                  {session.isActive && (
                    <Badge variant="primary" size="xs" dot dotPulse>{t('common.active')}</Badge>
                  )}
                </div>
                <span className={cn(
                  'text-sm font-semibold',
                  session.attendanceRate >= 80 ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400' :
                  session.attendanceRate >= 60 ? 'text-mtu-gold-600 dark:text-mtu-gold-400' : 'text-mtu-orange-600 dark:text-mtu-orange-400'
                )}>
                  %{session.attendanceRate.toFixed(0)}
                </span>
              </div>

              <ProgressBar
                value={session.attendanceRate}
                max={100}
                variant="glass"
                size="sm"
                color={getAttendanceColor()}
                animated={!reducedMotion}
              />

              <div className="flex items-center justify-between mt-1.5 text-xs text-mtu-gray-600 dark:text-mtu-gray-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                  {formatSessionTime(session.startTime, session.endTime)}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                  {session.attendedStudents}/{session.totalStudents}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
