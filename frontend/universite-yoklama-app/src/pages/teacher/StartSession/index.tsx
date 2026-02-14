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
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { toast } from '@/components/molecules/Toast';
import { attendanceApi } from '@/services/api/attendanceApi';
import { cn } from '@/utils/cn';
import type { UpcomingSession } from '@/types/attendance.types';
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
    refetchInterval: 30000, // Her 30 saniye yenile
    enabled: !!user?.id,
  });

  // Yoklama başlatma mutation
  const startMutation = useMutation({
    mutationFn: attendanceApi.startFromTemplate,
    onSuccess: (data) => {
      // Modal'ı kapat ve listeyi yenile
      setDurationModalSession(null);
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
      // Aktif oturum sayfasına yönlendir
      navigate(`/teacher/active-session/${data.id}`);
    },
    onError: (error: any) => {
      setDurationModalSession(null);
      if (error?.response?.status === 409) {
        toast.warning(
          error.response?.data?.message || 'Bu ders için zaten aktif bir yoklama oturumu var.'
        );
        // Refresh the session list to show the active session card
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
          <p className="text-mtu-gray-400">Oturumlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-400 mb-4">
            {error instanceof Error ? error.message : 'Oturumlar yüklenemedi'}
          </p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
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
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Geri dön"
          >
            <ArrowLeft className="w-6 h-6 text-mtu-gray-400" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Play className="w-7 h-7 text-mtu-turquoise-400" aria-hidden="true" />
              Yoklama Başlat
            </h1>
            <p className="text-mtu-gray-400">
              Yaklaşan oturumlarınız için yoklama başlatın
            </p>
          </div>
        </motion.header>

        {/* Oturum Listesi */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-mtu-gray-400" aria-hidden="true" />
              Bugünkü Oturumlar
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              className="text-mtu-gray-400 hover:text-white"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>

          {sessions.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Başlatılacak Oturum Yok"
              description="Şu anda yoklama başlatabileceğiniz bir oturum bulunmuyor. Oturumlar saatinden 30 dakika önce görünür."
            />
          ) : (
            sessions.map((session) =>
              session.hasActiveSession ? (
                <ActiveSessionCard
                  key={`active-${session.sessionTemplateId}-${session.courseId}`}
                  sessionInfo={session}
                />
              ) : (
                <SessionCard
                  key={`${session.sessionTemplateId}-${session.courseId}`}
                  session={session}
                  onStart={() => setDurationModalSession(session)}
                  reducedMotion={reducedMotion}
                />
              )
            )
          )}
        </motion.div>

        {/* Hata mesajı (409 is handled via toast in onError) */}
        {startMutation.isError && (startMutation.error as any)?.response?.status !== 409 && (
          <motion.div
            variants={itemVariants}
            className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-center"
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
  onStart: () => void;
  reducedMotion: boolean;
}

function SessionCard({ session, onStart, reducedMotion }: SessionCardProps) {
  const minutesText =
    session.isFinalized
      ? 'Sonuçlandırıldı'
      : session.minutesUntilStart > 0
        ? `${Math.round(session.minutesUntilStart)} dk sonra`
        : 'Şimdi başlatılabilir';

  const sessionTypeLabel = session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama';

  const badgeLabel = session.isFinalized
    ? 'TAMAMLANDI'
    : session.canStart
      ? 'HAZIR'
      : 'BEKLİYOR';

  const badgeClass = session.isFinalized
    ? 'bg-blue-500/20 text-blue-400'
    : session.canStart
      ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400'
      : 'bg-mtu-gray-500/20 text-mtu-gray-400';

  return (
    <GlassCard
      variant={session.canStart ? 'light' : 'dark'}
      padding="md"
      className={cn(!session.canStart && 'opacity-60')}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={cn('px-2 py-0.5 text-xs font-medium rounded', badgeClass)}>
              {badgeLabel}
            </span>
            <span className="text-xs text-mtu-gray-500">{sessionTypeLabel}</span>
          </div>
          <h3 className="text-white font-medium">
            {session.courseCode} - {session.courseName}
          </h3>
          <div className="flex flex-wrap items-center gap-4 text-sm text-mtu-gray-400 mt-1">
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" aria-hidden="true" />
              {session.startTime} - {session.endTime}
            </span>
            {session.classroomName && (
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {session.classroomName} ({session.tolerance}m)
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              'text-sm whitespace-nowrap',
              session.isFinalized ? 'text-blue-400' : session.canStart ? 'text-green-400' : 'text-mtu-gray-500'
            )}
          >
            {minutesText}
          </span>
          <Button
            variant="turquoise"
            size="sm"
            onClick={onStart}
            disabled={!session.canStart}
          >
            <Play className="w-4 h-4 mr-1" aria-hidden="true" />
            Başlat
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}
