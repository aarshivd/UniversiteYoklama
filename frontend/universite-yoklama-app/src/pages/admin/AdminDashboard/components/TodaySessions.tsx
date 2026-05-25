import { getNow } from '@/utils/timeUtils';
'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, User, Play, CheckCircle, Timer } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { EmptyState } from '@/components/molecules/EmptyState';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { TodaySession } from '../types';

interface TodaySessionsProps {
  sessions: TodaySession[];
}

type SessionStatus = 'active' | 'completed' | 'upcoming';

function getSessionStatus(session: TodaySession): SessionStatus {
  if (session.isActive) return 'active';
  try {
    const now = getNow();
    const endParts = session.endTime.split(':');
    if (endParts.length >= 2) {
      const endHour = parseInt(endParts[0]!, 10);
      const endMin = parseInt(endParts[1]!, 10);
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const endMinutes = endHour * 60 + endMin;
      if (currentMinutes < endMinutes) return 'upcoming';
    }
  } catch {
  }
  return 'completed';
}

function getStatusConfig(t: ReturnType<typeof useTranslation>['t']): Record<SessionStatus, {
  borderClass: string;
  bgClass: string;
  shadowClass: string;
  badge: { variant: 'primary' | 'success' | 'warning'; icon: typeof Play; label: string };
}> {
  return {
    active: {
      borderClass: 'border-l-3 border-l-mtu-turquoise-500!',
      bgClass: 'bg-mtu-turquoise-50/30! dark:bg-mtu-turquoise-500/10!',
      shadowClass: 'shadow-[0_0_20px_rgba(18,167,205,0.12)] dark:shadow-[0_0_20px_rgba(18,167,205,0.15)]',
      badge: { variant: 'primary', icon: Play, label: t('admin.activeSession') },
    },
    completed: {
      borderClass: 'border-l-3 border-l-mtu-navy-400!',
      bgClass: 'bg-mtu-navy-50/20 dark:bg-mtu-navy-500/5',
      shadowClass: '',
      badge: { variant: 'success', icon: CheckCircle, label: t('admin.completedSession') },
    },
    upcoming: {
      borderClass: 'border-l-3 border-l-mtu-gold-500!',
      bgClass: 'bg-mtu-gold-50/20 dark:bg-mtu-gold-500/5',
      shadowClass: '',
      badge: { variant: 'warning', icon: Timer, label: t('admin.upcomingSession') },
    },
  };
}

export default function TodaySessions({ sessions }: TodaySessionsProps) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const statusConfig = useMemo(() => getStatusConfig(t), [t]);

  const activeCount = sessions.filter((s) => s.isActive).length;

  const sortedSessions = useMemo(() => {

    return [...sessions].sort((a, b) => {

      const statusOrder: Record<SessionStatus, number> = { active: 0, upcoming: 1, completed: 2 };
      const statusA = getSessionStatus(a);
      const statusB = getSessionStatus(b);
      if (statusOrder[statusA] !== statusOrder[statusB]) {
        return statusOrder[statusA] - statusOrder[statusB];
      }
      return a.startTime.localeCompare(b.startTime);
    });
  }, [sessions]);

  return (
    <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
            <Calendar className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{t('dashboard.todaySessions')}</h3>
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <Badge variant="primary" size="xs">
              <Play className="w-3 h-3 mr-1" />
              {activeCount} {t('admin.activeCount')}
            </Badge>
          )}
          <Badge variant="default" size="xs">
            {sessions.length} {t('admin.sessionCount')}
          </Badge>
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={t('admin.noSessionsToday')}
          size="sm"
        />
      ) : (
        <div className="space-y-3 max-h-72 lg:max-h-96 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-mtu-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full">
          {sortedSessions.map((session, index) => {
  
            const status = getSessionStatus(session);
            const config = statusConfig[status];
            const BadgeIcon = config.badge.icon;

            return (
              <motion.div
                key={`${session.courseName}-${session.startTime}-${index}`}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                className={`
                  p-3 rounded-xl transition-all duration-300 glass-inner
                  ${config.borderClass} ${config.bgClass} ${config.shadowClass}
                  hover:shadow-[0_4px_20px_rgba(38,47,89,0.08)] hover:-translate-y-0.5
                `}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-mtu-navy-900 dark:text-white truncate">
                        {session.courseName}
                      </p>
                      <Badge variant={config.badge.variant} size="xs">
                        <BadgeIcon className="w-3 h-3 mr-1" />
                        {config.badge.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {session.teacherName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {session.startTime.includes('T') ? (session.startTime.split('T')[1] ?? '').substring(0, 5) : session.startTime.substring(0, 5)} - {session.endTime.includes('T') ? (session.endTime.split('T')[1] ?? '').substring(0, 5) : session.endTime.substring(0, 5)}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {sessions.length > 8 && (
            <p className="text-center text-sm text-mtu-gray-500 pt-2">
              {t('admin.totalSessions', { count: sessions.length.toString() })}
            </p>
          )}
        </div>
      )}
    </GlassCard>
  );
}

