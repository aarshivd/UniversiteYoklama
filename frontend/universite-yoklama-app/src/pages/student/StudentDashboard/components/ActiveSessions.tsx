'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Clock, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { ActiveSession } from '../types';

interface ActiveSessionsProps {
  sessions: ActiveSession[];
  isLoading?: boolean;
  onRefetch?: () => void;
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

interface CountdownTimerProps {
  initialSeconds: number;
  onExpire?: () => void;
}

function CountdownTimer({ initialSeconds, onExpire }: CountdownTimerProps) {
  const [seconds, setSeconds] = useState(initialSeconds);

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

  return (
    <div
      className={`font-mono text-lg font-bold ${
        isUrgent ? 'text-red-500 animate-pulse' : 'text-mtu-turquoise-400'
      }`}
    >
      {formatTime(seconds)}
    </div>
  );
}

function SessionsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2].map((i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-white/10 border border-white/20 animate-pulse"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-3">
              <div className="h-4 w-16 rounded bg-white/20" />
              <div className="h-5 w-40 rounded bg-white/20" />
              <div className="h-4 w-24 rounded bg-white/20" />
            </div>
            <div className="space-y-2">
              <div className="h-6 w-16 rounded bg-white/20" />
              <div className="h-9 w-24 rounded bg-white/20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptySessions() {
  return (
    <div className="text-center py-8">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-mtu-navy-800 flex items-center justify-center">
        <QrCode className="w-8 h-8 text-mtu-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
        Aktif Oturum Yok
      </h3>
      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        Şu anda katılabileceğin yoklama oturumu bulunmuyor
      </p>
    </div>
  );
}

export default function ActiveSessions({
  sessions,
  isLoading,
  onRefetch,
}: ActiveSessionsProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="lg">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white">
            Aktif Oturumlar
          </h2>
        </div>
        <SessionsSkeleton />
      </GlassCard>
    );
  }

  if (sessions.length === 0) {
    return (
      <GlassCard variant="default" padding="lg">
        <EmptySessions />
      </GlassCard>
    );
  }

  return (
    <GlassCard
      variant="colored"
      padding="lg"
      className="bg-gradient-to-br from-mtu-navy-600 to-mtu-turquoise-600"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
          <h2 className="text-xl font-bold text-white">Aktif Oturumlar</h2>
        </div>
        <Badge variant="glass" size="sm" className="bg-white/20 text-white border-white/30">
          {sessions.length} aktif
        </Badge>
      </div>

      <div className="space-y-4">
        <AnimatePresence>
          {sessions.map((session, index) => (
            <motion.div
              key={session.sessionId}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.1 }}
              className="p-4 rounded-xl bg-white/10 border border-white/20
                         hover:bg-white/15 transition-all duration-300"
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
                  <h3 className="font-semibold text-white truncate">
                    {session.courseName}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-white/60">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{session.classroomName}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-white/60" />
                    <CountdownTimer
                      initialSeconds={session.remainingTime}
                      onExpire={onRefetch}
                    />
                  </div>
                  <Button
                    variant="turquoise"
                    size="sm"
                    onClick={() =>
                      navigate('/student/qr-scanner', {
                        state: { sessionId: session.sessionId },
                      })
                    }
                    className="shadow-lg shadow-mtu-turquoise-500/30"
                  >
                    <QrCode className="w-4 h-4 mr-1" />
                    QR Tara
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </GlassCard>
  );
}
