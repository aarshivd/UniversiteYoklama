'use client';

import { motion } from 'framer-motion';
import { Calendar, Clock, User, Play, CheckCircle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { TodaySession } from '../types';

interface TodaySessionsProps {
  sessions: TodaySession[];
}

export default function TodaySessions({ sessions }: TodaySessionsProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  const activeCount = sessions.filter((s) => s.isActive).length;

  // Sort sessions: active first, then by start time
  const sortedSessions = [...sessions].sort((a, b) => {
    if (a.isActive && !b.isActive) return -1;
    if (!a.isActive && b.isActive) return 1;
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <GlassCard variant="light" padding="lg" className="h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Bugünkü Oturumlar</h3>
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <Badge variant="success" size="xs">
              <Play className="w-3 h-3 mr-1" />
              {activeCount} aktif
            </Badge>
          )}
          <Badge variant="default" size="xs">
            {sessions.length} oturum
          </Badge>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
          <Calendar className="w-12 h-12 mb-4 opacity-50" />
          <p>Bugün planlanmış oturum yok</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-mtu-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full">
          {sortedSessions.slice(0, 6).map((session, index) => (
            <motion.div
              key={`${session.courseName}-${session.startTime}-${index}`}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className={`
                p-3 rounded-xl border transition-all
                ${
                  session.isActive
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-mtu-gray-50 dark:bg-white/5 border-mtu-gray-200 dark:border-white/10'
                }
              `}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-mtu-navy-900 dark:text-white truncate">
                      {session.courseName}
                    </p>
                    {session.isActive ? (
                      <Badge variant="success" size="xs">
                        <Play className="w-3 h-3 mr-1" />
                        Aktif
                      </Badge>
                    ) : (
                      <Badge variant="default" size="xs">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Tamamlandı
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {session.teacherName}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {session.startTime} - {session.endTime}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {sessions.length > 6 && (
            <p className="text-center text-sm text-mtu-gray-500 pt-2">
              ve {sessions.length - 6} oturum daha...
            </p>
          )}
        </div>
      )}
    </GlassCard>
  );
}
