'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Clock, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import type { ActiveSession } from '../types';

interface ActiveSessionsProps {
  readonly sessions: readonly ActiveSession[];
  readonly isLoading?: boolean;
  readonly onRefetch?: () => void;
}

const formatTime = (seconds: number): { mins: number; secs: number; formatted: string } => {
  
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return {
    mins,
    secs,
    formatted: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
  };
};

interface CountdownTimerProps {
  readonly initialSeconds: number;
  readonly onExpire?: () => void;
}

function CountdownTimer({ initialSeconds, onExpire }: Readonly<CountdownTimerProps>) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
  
    if (seconds <= 0) {
      onExpire?.();
      return;
    }

    const timer = setInterval(() => {
  
      setSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [seconds, onExpire]);

  const isUrgent = seconds < 60;
  const { mins, secs, formatted } = formatTime(seconds);

  return (
    <div
      role="timer"
      aria-live="polite"
      aria-atomic="true"
      aria-label={`${mins}:${secs.toString().padStart(2,'0')}${isUrgent ? '!' : ''}`}
      className={cn(
        'font-mono text-lg font-bold',
        isUrgent
          ? `text-mtu-orange-400 ${reducedMotion ? '' : 'animate-pulse'}`
          : 'text-mtu-turquoise-300'
      )}
    >
      <span aria-hidden="true">{formatted}</span>
    </div>
  );
}

function SessionsSkeleton({ loadingLabel }: { loadingLabel: string }) {
  return (
    <div className="space-y-4" role="status" aria-label={loadingLabel}>
      {[1, 2].map((i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-mtu-gray-100/60 dark:bg-mtu-navy-700/50 border border-mtu-gray-200/50 dark:border-mtu-navy-600/30 animate-pulse"
          aria-hidden="true"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="h-4 w-16 rounded bg-mtu-gray-200 dark:bg-mtu-navy-600" />
              <div className="h-5 w-40 rounded bg-mtu-gray-200 dark:bg-mtu-navy-600" />
              <div className="h-4 w-24 rounded bg-mtu-gray-200 dark:bg-mtu-navy-600" />
            </div>
            <div className="space-y-2">
              <div className="h-6 w-16 rounded bg-mtu-gray-200 dark:bg-mtu-navy-600" />
              <div className="h-9 w-24 rounded bg-mtu-gray-200 dark:bg-mtu-navy-600" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptySessions({ emptyTitle, emptyDesc }: { emptyTitle: string; emptyDesc: string }) {
  return (
    <div className="text-center py-8" role="status" aria-live="polite">
      <div
        className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-navy-700/50 flex items-center justify-center"
        aria-hidden="true"
      >
        <QrCode className="w-8 h-8 text-mtu-turquoise-400 dark:text-mtu-turquoise-400" />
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

export default function ActiveSessions({
  sessions,
  isLoading,
  onRefetch,
}: Readonly<ActiveSessionsProps>) {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="none" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15 overflow-hidden">
        {/* Colored header strip */}
        <div className="px-6 py-4 bg-gradient-to-r from-mtu-navy-500/15 via-mtu-turquoise-500/10 to-transparent dark:from-mtu-navy-600/25 dark:via-mtu-turquoise-500/15 dark:to-transparent border-b border-mtu-navy-200/20 dark:border-mtu-navy-600/20">
          <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            {t('attendance.activeSessions')}
          </h2>
        </div>
        <div className="p-6 bg-mtu-navy-50/30 dark:bg-transparent">
          <SessionsSkeleton loadingLabel={t('attendance.loadingSessionsAria')} />
        </div>
      </GlassCard>
    );
  }

  if (sessions.length === 0) {
    return (
      <GlassCard variant="default" padding="none" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20 overflow-hidden">
        {/* Colored header strip */}
        <div className="px-6 py-4 bg-gradient-to-r from-mtu-navy-500/15 via-mtu-turquoise-500/10 to-transparent dark:from-mtu-navy-600/25 dark:via-mtu-turquoise-500/15 dark:to-transparent border-b border-mtu-navy-200/20 dark:border-mtu-navy-600/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-navy-400/20 to-mtu-turquoise-500/15 border border-mtu-navy-300/20 dark:border-mtu-navy-600/20">
              <QrCode className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
              {t('attendance.activeSessions')}
            </h2>
          </div>
        </div>
        <div className="p-6 bg-mtu-navy-50/40 dark:bg-transparent">
          <EmptySessions
            emptyTitle={t('attendance.noActiveSessions')}
            emptyDesc={t('attendance.noActiveSessionsDesc')}
          />
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard
      variant="colored"
      padding="none"
      className="bg-gradient-to-br from-mtu-navy-700 via-mtu-navy-600 to-mtu-turquoise-700 border-0 shadow-xl shadow-mtu-navy-500/20 glow-turquoise overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-3 h-3 rounded-full bg-mtu-turquoise-400',
                !reducedMotion && 'animate-pulse'
              )}
              aria-hidden="true"
            />
            <h2 id="active-sessions-heading" className="text-xl font-bold text-white">
              {t('attendance.activeSessions')}
            </h2>
            <span className="sr-only">({t('attendance.liveLabel')})</span>
          </div>
          <Badge
            variant="glass"
            size="sm"
            className="bg-white/20 text-white border-white/30"
            aria-label={t('attendance.activeCount', { count: sessions.length })}
          >
            {t('attendance.activeCount', { count: sessions.length })}
          </Badge>
        </div>
      </div>

      {/* Sessions list */}
      <div className="p-6">
        <div
          className="space-y-4"
          aria-labelledby="active-sessions-heading"
          aria-live="polite"
        >
          <AnimatePresence>
            {sessions.map((session, index) => (
              <motion.article
                key={session.sessionId}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.1 }}
                className="p-4 rounded-xl bg-gradient-to-r from-white/15 to-mtu-turquoise-400/10 border border-white/20 hover:from-white/20 hover:to-mtu-turquoise-400/15 transition-all duration-300"
                aria-label={`${session.courseName}, ${session.classroomName}`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <Badge
                      variant="outline"
                      size="xs"
                      className="mb-2 text-white/80 border-white/30"
                    >
                      {session.courseCode}
                    </Badge>
                    <p className="font-semibold text-white truncate m-0">
                      {session.courseName}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-white/60">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{session.classroomName}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-white/60" aria-hidden="true" />
                      <CountdownTimer
                        initialSeconds={session.remainingTime}
                        onExpire={onRefetch}
                      />
                    </div>
                    <Button
                      variant="turquoise"
                      size="sm"
                      glow
                      onClick={() =>
                        navigate('/student/qr-scanner', {
                          state: { sessionId: session.sessionId },
                        })
                      }
                      className="shadow-lg shadow-mtu-turquoise-500/40"
                      aria-label={t('attendance.scanQRForCourse', { courseName: session.courseName })}
                    >
                      <QrCode className="w-4 h-4 mr-1" aria-hidden="true" />
                      {t('attendance.scanQR')}
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </GlassCard>
  );
}
