'use client';

import { motion } from 'framer-motion';
import { Play, Users, Clock, MapPin, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { EmptyState } from '@/components/molecules/EmptyState';
import type { ActiveSessionItem } from '../types';

interface ActiveSessionsProps {
  sessions: ActiveSessionItem[];
  isLoading?: boolean;
}

export default function ActiveSessions({ sessions, isLoading }: ActiveSessionsProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="lg">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-white/10 rounded mb-4" />
          <div className="h-32 bg-white/10 rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  if (sessions.length === 0) {
    return (
      <GlassCard variant="navy" padding="lg">
        <div className="text-center py-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center">
            <Play className="w-10 h-10 text-mtu-turquoise-400" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            Yoklama Başlat
          </h3>
          <p className="text-mtu-gray-400 mb-6">
            Şu anda aktif yoklama oturumunuz yok. Hızlıca başlamak için tıklayın.
          </p>
          <Button
            variant="turquoise"
            size="lg"
            onClick={() => navigate('/teacher/start-session')}
          >
            <Play className="w-5 h-5 mr-2" />
            Yoklama Başlat
          </Button>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="default" padding="lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-white">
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30"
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

                <h3 className="font-semibold text-white truncate mb-2">
                  {session.courseName}
                </h3>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1 text-mtu-gray-400">
                    <Users className="w-3.5 h-3.5" />
                    <span>
                      <span className="text-mtu-turquoise-400 font-semibold">{session.attendedCount}</span>
                      /{session.totalStudents}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-mtu-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-mtu-gray-400 col-span-2">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{session.classroomName}</span>
                  </div>
                </div>

                {/* Attendance Progress */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-mtu-gray-400">Katılım</span>
                    <span className="text-mtu-turquoise-400 font-semibold">
                      %{session.totalStudents > 0 ? ((session.attendedCount / session.totalStudents) * 100).toFixed(0) : 0}
                    </span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${session.totalStudents > 0 ? (session.attendedCount / session.totalStudents) * 100 : 0}%`
                      }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="h-full bg-mtu-turquoise-500 rounded-full"
                    />
                  </div>
                </div>
              </div>

              <Button
                variant="turquoise"
                size="sm"
                onClick={() => navigate(`/teacher/active-session/${session.sessionId}`)}
              >
                <ExternalLink className="w-4 h-4 mr-1" />
                Yönet
              </Button>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
