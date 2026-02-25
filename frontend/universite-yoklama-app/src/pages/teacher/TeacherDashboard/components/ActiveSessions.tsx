'use client';

import { motion } from 'framer-motion';
import { Play, Users, Clock, MapPin, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import type { ActiveSessionItem } from '../types';

interface ActiveSessionsProps {
  readonly sessions: readonly ActiveSessionItem[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function ActiveSessions({
  sessions,
  isLoading,
  reducedMotion = false,
}: Readonly<ActiveSessionsProps>) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="24px" width="192px" className="mb-4 rounded" />
          <Skeleton variant="card" height="128px" className="rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  if (sessions.length === 0) {
    return (
      <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
        <div className="text-center py-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20 flex items-center justify-center">
            <Play className="w-10 h-10 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Yoklama Başlat
          </h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-6">
            Şu anda aktif yoklama oturumunuz yok. Hızlıca başlamak için tıklayın.
          </p>
          <Button
            variant="turquoise"
            size="lg"
            onClick={() => navigate('/teacher/start-session')}
          >
            <Play className="w-5 h-5 mr-2" aria-hidden="true" />
            Yoklama Başlat
          </Button>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="lg" shadow="sm" className="h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Play className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            Aktif Oturumlar
          </h2>
          <Badge variant="success" size="sm" dot dotPulse>
            {sessions.length} aktif
          </Badge>
        </div>
      </div>

      <div className="space-y-3">
        {sessions.map((session, index) => (
          <motion.div
            key={session.sessionId || index}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
            className="p-4 rounded-xl bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" size="xs">
                    {session.courseCode}
                  </Badge>
                  <Badge variant="success" size="xs" dot dotPulse>
                    Aktif
                  </Badge>
                </div>

                <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate mb-2">
                  {session.courseName}
                </h3>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-semibold">{session.attendedCount}</span>
                      /{session.totalStudents}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 col-span-2">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{session.classroomName}</span>
                  </div>
                </div>

                {/* Attendance Progress */}
                <div className="mt-3">
                  <ProgressBar
                    value={session.attendedCount}
                    max={session.totalStudents}
                    label="Katılım"
                    showPercentage
                    variant="glass"
                    size="sm"
                    color="turquoise"
                    animated={!reducedMotion}
                  />
                </div>
              </div>

              <Button
                variant="turquoise"
                size="sm"
                onClick={() => navigate(`/teacher/active-session/${session.sessionId}`)}
              >
                <ExternalLink className="w-4 h-4 mr-1" aria-hidden="true" />
                Yönet
              </Button>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
