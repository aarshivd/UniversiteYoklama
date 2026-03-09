'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Play,
  Clock,
  MapPin,
  RefreshCw,
  Loader2,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { toast } from '@/components/molecules/Toast';
import { attendanceApi } from '@/services/api/attendanceApi';
import { cn } from '@/utils/cn';
import type { UpcomingSession } from '@/types/attendance.types';
import { sessionTypeConfig } from './types';
import DurationModal from './components/DurationModal';
import ActiveSessionCard from './components/ActiveSessionCard';

export default function StartSession() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reducedMotion = usePrefersReducedMotion();

  // Duration modal state
  const [durationModalSession, setDurationModalSession] = useState<UpcomingSession | null>(null);

  // Yaklaşan oturumları getir
  const {
    data: sessions = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['upcoming-sessions'],
    queryFn: () => attendanceApi.getUpcomingSessions(),
    refetchInterval: 30000,
    enabled: !!user?.id,
  });

  // Yoklama başlatma mutation
  const startMutation = useMutation({
    mutationFn: attendanceApi.startFromTemplate,
    onSuccess: (data) => {
      setDurationModalSession(null);
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
      navigate(`/teacher/active-session/${data.id}`);
    },
    onError: (error: any) => {
      setDurationModalSession(null);
      if (error?.response?.status === 409) {
        toast.warning(
          error.response?.data?.message || 'Bu ders için zaten aktif bir yoklama oturumu var.'
        );
        queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
      }
    },
  });

  // Yoklama başlat (modal'dan onay geldiğinde)
  const handleStartConfirm = (durationMinutes: number) => {
    if (!durationModalSession) return;
    startMutation.mutate({
      sessionTemplateId: durationModalSession.sessionTemplateId,
      durationMinutes,
    });
  };

  // Animation variants
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Oturumlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
            {error instanceof Error ? error.message : 'Oturumlar yüklenemedi'}
          </p>
          <Button variant="turquoise" onClick={() => refetch()}>
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 max-w-5xl mx-auto"
      >
        {/* Header */}
        <motion.header variants={itemVariants} className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-mtu-navy-50 dark:hover:bg-white/10 transition-colors"
            aria-label="Geri dön"
          >
            <ArrowLeft className="w-6 h-6 text-mtu-navy-400 dark:text-mtu-gray-400" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 shadow-lg shadow-mtu-turquoise-500/20">
              <Play className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
                Yoklama Başlat
              </h1>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
                Yaklaşan oturumlarınız için yoklama başlatın
              </p>
            </div>
          </div>
        </motion.header>

        {/* Oturum Listesi */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-600 shadow-md shadow-mtu-gold-500/15">
                <Calendar className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
                Bugünkü Oturumlar
              </h2>
            </div>
            <Badge variant="primary" size="sm" className="bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white border-0">
              {sessions.length} oturum
            </Badge>
          </div>

          {sessions.length === 0 ? (
            <GlassCard variant="light" padding="lg">
              <EmptyState
                icon={Clock}
                title="Başlatılacak Oturum Yok"
                description="Şu anda yoklama başlatabileceğiniz bir oturum bulunmuyor. Oturumlar saatinden 30 dakika önce görünür."
              />
            </GlassCard>
          ) : (
            <div className="space-y-3">
              {sessions.map((session, index) =>
                session.hasActiveSession ? (
                  <ActiveSessionCard
                    key={`active-${session.sessionTemplateId}-${session.courseId}`}
                    sessionInfo={session}
                  />
                ) : (
                  <SessionCard
                    key={`${session.sessionTemplateId}-${session.courseId}`}
                    session={session}
                    index={index}
                    onStart={() => setDurationModalSession(session)}
                    reducedMotion={reducedMotion}
                  />
                )
              )}
            </div>
          )}
        </motion.div>

        {/* Hata mesajı */}
        {startMutation.isError && (startMutation.error as any)?.response?.status !== 409 && (
          <motion.div
            variants={itemVariants}
            className="p-4 rounded-xl bg-red-100/60 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-center"
            role="alert"
          >
            {startMutation.error instanceof Error
              ? startMutation.error.message
              : 'Yoklama başlatılırken bir hata oluştu'}
          </motion.div>
        )}
      </motion.div>

      {/* Duration Modal */}
      <DurationModal
        isOpen={durationModalSession !== null}
        onClose={() => setDurationModalSession(null)}
        onConfirm={handleStartConfirm}
        session={durationModalSession}
        isStarting={startMutation.isPending}
      />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SESSION CARD COMPONENT (Yoklama henüz başlatılmamış oturumlar için)
// ─────────────────────────────────────────────────────────────────────────────

interface SessionCardProps {
  session: UpcomingSession;
  index: number;
  onStart: () => void;
  reducedMotion: boolean;
}

function SessionCard({ session, index, onStart, reducedMotion }: SessionCardProps) {
  const minutesText =
    session.isFinalized
      ? 'Sonuçlandırıldı'
      : !session.canStart && session.minutesUntilStart < 0
        ? 'Süresi doldu'
        : session.minutesUntilStart > 0
          ? `${Math.round(session.minutesUntilStart)} dk sonra`
          : 'Şimdi başlatılabilir';

  const typeConfig = sessionTypeConfig[session.sessionType as keyof typeof sessionTypeConfig] || sessionTypeConfig.Theoretical;

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
      transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
    >
      <GlassCard
        variant="light"
        padding="md"
        hover="lift"
        className={cn(
          'border-l-4',
          typeConfig.borderLeft,
          !session.canStart && !session.isFinalized && 'opacity-60'
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Number + Info */}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {/* Sıra numarası - gradient backgrounds */}
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold text-white shadow-md',
              session.isFinalized
                ? 'bg-gradient-to-br from-mtu-navy-500 to-mtu-navy-600 shadow-mtu-navy-500/20'
                : session.canStart
                  ? 'bg-gradient-to-br from-emerald-400 to-emerald-500 shadow-emerald-500/20'
                  : 'bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-500 shadow-mtu-gold-500/20'
            )}>
              {index + 1}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {/* Status badge */}
                {session.isFinalized ? (
                  <Badge variant="secondary" size="xs">TAMAMLANDI</Badge>
                ) : !session.canStart && session.minutesUntilStart < 0 ? (
                  <Badge variant="secondary" size="xs">SÜRESİ DOLDU</Badge>
                ) : session.canStart ? (
                  <Badge variant="success" size="xs" dot dotPulse>HAZIR</Badge>
                ) : (
                  <Badge variant="warning" size="xs">BEKLİYOR</Badge>
                )}
                {/* Course code */}
                <Badge variant="outline" size="xs">
                  {session.courseCode}
                </Badge>
                {/* Session type badge - brand colors */}
                <Badge variant={typeConfig.badgeVariant} size="xs">
                  {typeConfig.label}
                </Badge>
              </div>

              <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                {session.courseName}
              </h3>

              <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                <span className="flex items-center gap-1.5">
                  <span className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/10">
                    <Clock className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                  </span>
                  <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                    {session.startTime} - {session.endTime}
                  </span>
                </span>
                {session.classroomName && (
                  <span className="flex items-center gap-1.5">
                    <span className="p-1 rounded-md bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10">
                      <MapPin className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {session.classroomName} ({session.tolerance}m)
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Time + Button */}
          <div className="flex items-center gap-3 sm:flex-shrink-0">
            <span
              className={cn(
                'text-sm whitespace-nowrap font-medium',
                session.isFinalized || (!session.canStart && session.minutesUntilStart < 0)
                  ? 'text-mtu-navy-500 dark:text-mtu-navy-300'
                  : session.canStart
                    ? 'text-emerald-500 dark:text-emerald-400 font-bold'
                    : 'text-mtu-gold-600 dark:text-mtu-gold-400'
              )}
            >
              {minutesText}
            </span>
            {session.canStart && !reducedMotion ? (
              <motion.div
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              >
                <Button
                  variant="turquoise"
                  size="sm"
                  glow
                  onClick={onStart}
                >
                  Başlat
                </Button>
              </motion.div>
            ) : (
              <Button
                variant="turquoise"
                size="sm"
                onClick={onStart}
                disabled={!session.canStart}
              >
                Başlat
              </Button>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
