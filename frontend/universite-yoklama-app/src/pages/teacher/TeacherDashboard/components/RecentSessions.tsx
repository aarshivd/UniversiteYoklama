'use client';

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

const getAttendanceColor = (rate: number): 'success' | 'warning' | 'error' => {
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'warning';
  return 'error';
};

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
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div aria-busy="true">
          <Skeleton variant="glass" height="20px" width="140px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="glass" height="56px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="default" padding="md">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
          <h3 className="font-semibold text-white">Son Oturumlar</h3>
          {sessions.length > 0 && (
            <Badge variant="glass" size="xs">{sessions.length}</Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/teacher/session-history')}
          className="text-mtu-gray-400 hover:text-white"
        >
          Tümü
          <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
        </Button>
      </div>

      {sessions.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-500/10 flex items-center justify-center">
            <Clock className="w-6 h-6 text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-400">Henüz oturum geçmişi yok</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.slice(0, 5).map((session, index) => (
            <motion.div
              key={session.sessionId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className="p-3 rounded-xl bg-white/5 border border-white/10"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="outline" size="xs">{session.courseCode}</Badge>
                  {session.isActive && (
                    <Badge variant="success" size="xs" dot dotPulse>Aktif</Badge>
                  )}
                </div>
                <span className={cn(
                  'text-sm font-semibold',
                  session.attendanceRate >= 80 ? 'text-emerald-400' :
                  session.attendanceRate >= 60 ? 'text-amber-400' : 'text-red-400'
                )}>
                  %{session.attendanceRate.toFixed(0)}
                </span>
              </div>

              <ProgressBar
                value={session.attendanceRate}
                max={100}
                variant="glass"
                size="xs"
                color={getAttendanceColor(session.attendanceRate)}
                animated={!reducedMotion}
              />

              <div className="flex items-center justify-between mt-1.5 text-xs text-mtu-gray-500">
                <span>{formatSessionTime(session.startTime, session.endTime)}</span>
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" aria-hidden="true" />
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
