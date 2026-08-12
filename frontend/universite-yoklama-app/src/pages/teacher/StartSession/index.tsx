import { getNow } from '@/utils/timeUtils';
'use client';

import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useTranslation } from '@/hooks/useTranslation';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Play,
  Clock,
  MapPin,
  Calendar,
  AlertCircle,
  FileText,
  Layers,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureFlags } from '@/contexts/FeatureFlagsContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useSelectedSemester } from '@/hooks/useSemesters';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { toast } from '@/components/molecules/Toast';
import { attendanceApi } from '@/services/api/attendanceApi';
import { examApi } from '@/services/api/examApi';
import { cn } from '@/utils/cn';
import { getLocalDateString } from '@/utils/date';
import { formatTime } from '@/utils/formatters';
import type { UpcomingSession } from '@/types/attendance.types';
import type { ExamSession } from '@/types/exam.types';
import { EXAM_TYPE_LABELS } from '@/types/exam.types';
import { sessionTypeConfig } from './types';
import DurationModal from './components/DurationModal';
import ActiveSessionCard from './components/ActiveSessionCard';
import BlockSelectionModal from './components/BlockSelectionModal';

export default function StartSession() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reducedMotion = usePrefersReducedMotion();

  const [durationModalSession, setDurationModalSession] = useState<UpcomingSession | null>(null);
  const [examDurationModal, setExamDurationModal] = useState<ExamSession | null>(null);

  const { blockAttendance: blockFeatureEnabled } = useFeatureFlags();
  const [selectionMode, setSelectionMode] = useState<'single' | 'block'>('single');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<Set<number>>(new Set());
  const [blockModalOpen, setBlockModalOpen] = useState(false);

  const { selectedSemesterId, setSelectedSemesterId, isLoading: isLoadingSemesters } = useSelectedSemester();

  const {
    data: sessions = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['upcoming-sessions', selectedSemesterId],
    queryFn: () => attendanceApi.getUpcomingSessions(selectedSemesterId ?? undefined),
    enabled: !!user?.id,
    staleTime: 5 * 60_000,
  });

  const { data: allExams = [] } = useQuery({
    queryKey: ['teacher-exams', selectedSemesterId],
    queryFn: () => examApi.getExams(selectedSemesterId!),
    enabled: !!selectedSemesterId && !!user?.id,
    staleTime: 5 * 60_000,
  });

  const upcomingExams = useMemo(() => {
  
    if (!allExams.length || !user?.id) return [];

    const now = getNow();
    const todayStr = getLocalDateString(now);

    return allExams.filter((exam) => {
  
      if (exam.teacherId !== user.id && exam.courseTeacherId !== user.id) return false;

      const examDate = exam.date || exam.startDateTime?.split('T')[0];
      if (!examDate) return false;

      return examDate >= todayStr;
    });
  }, [allExams, user?.id]);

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

  const startBlockMutation = useMutation({
    mutationFn: attendanceApi.startBlock,
    onSuccess: (data) => {
      setBlockModalOpen(false);
      setSelectedTemplateIds(new Set());
      setSelectionMode('single');
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
      toast.success(`${data.blockSize ?? 0} oturumluk blok yoklama başlatıldı.`);
      navigate(`/teacher/active-session/${data.id}`);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? 'Blok yoklama başlatılamadı.';
      toast.error(msg);
    },
  });

  const startExamMutation = useMutation({
    mutationFn: ({ examSessionId, durationMinutes }: { examSessionId: number; durationMinutes: number }) =>
      attendanceApi.startExamSession(examSessionId, durationMinutes),
    onSuccess: (data) => {
  
      setExamDurationModal(null);
      queryClient.invalidateQueries({ queryKey: ['upcoming-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-exams'] });
      navigate(`/teacher/active-session/${data.id}`);
    },
    onError: (error: any) => {
  
      setExamDurationModal(null);
      if (error?.response?.status === 409) {
        toast.warning(
          error.response?.data?.message || 'Bu sınav için zaten aktif bir yoklama oturumu var.'
        );
        queryClient.invalidateQueries({ queryKey: ['teacher-exams'] });
      }
    },
  });

  const handleStartConfirm = (durationMinutes: number) => {

    if (!durationModalSession) return;
    startMutation.mutate({
      sessionTemplateId: durationModalSession.sessionTemplateId,
      durationMinutes,
    });
  };

  const selectedSessions = useMemo(
    () => sessions.filter((s) => selectedTemplateIds.has(s.sessionTemplateId)),
    [sessions, selectedTemplateIds]
  );

  const firstSelected = selectedSessions[0];

  const computeDisabledReason = (s: UpcomingSession): string | null => {
    if (s.isFinalized) return 'Tamamlandı';
    if (s.hasActiveSession) return 'Aktif oturum var';
    if (s.isBlockMember) return 'Blokta zaten';
    if (!s.canStart) return 'Başlatma penceresi dışında';
    if (firstSelected) {
      if (s.courseId !== firstSelected.courseId) return 'Farklı ders';
      if (s.classroomName !== firstSelected.classroomName) return 'Farklı sınıf';
    }
    return null;
  };

  const handleToggleSelection = (templateId: number) => {
    setSelectedTemplateIds((prev) => {
      const next = new Set(prev);
      if (next.has(templateId)) next.delete(templateId);
      else next.add(templateId);
      return next;
    });
  };

  const handleStartBlockConfirm = (durationMinutes: number) => {
    if (selectedSessions.length < 2) {
      toast.warning('Blok için en az 2 oturum seçin.');
      return;
    }
    startBlockMutation.mutate({
      sessionTemplateIds: selectedSessions.map((s) => s.sessionTemplateId),
      durationMinutes,
    });
  };

  const toggleBlockMode = () => {
    setSelectionMode((mode) => (mode === 'block' ? 'single' : 'block'));
    setSelectedTemplateIds(new Set());
  };

  const handleExamStartConfirm = (durationMinutes: number) => {
  
    if (!examDurationModal) return;
    startExamMutation.mutate({
      examSessionId: examDurationModal.id,
      durationMinutes,
    });
  };

  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.sessionLoading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">{t('dashboard.errorOccurred')}</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
            {error instanceof Error ? error.message : t('attendance.sessionsLoadFailed')}
          </p>
          <Button variant="turquoise" onClick={() => refetch()}>
            {t('common.refresh')}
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
        className="max-w-4xl mx-auto space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">Yoklama Başlat</h1>
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            disabled={isLoadingSemesters || isLoading}
          />
        </div>

        <motion.header variants={itemVariants} className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg hover:bg-mtu-navy-50 dark:hover:bg-white/10 transition-colors shrink-0"
            aria-label={t('common.back')}
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-mtu-navy-400 dark:text-mtu-gray-400" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 shadow-lg shadow-mtu-turquoise-500/20 shrink-0">
              <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white truncate">
                {t('attendance.startSessionTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                {t('attendance.startSessionDesc')}
              </p>
            </div>
          </div>
        </motion.header>

        {}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-600 shadow-md shadow-mtu-gold-500/15">
                <Calendar className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
                {t('attendance.todayCourseSessions')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {blockFeatureEnabled && (
                <button
                  type="button"
                  onClick={toggleBlockMode}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                    selectionMode === 'block'
                      ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-navy-600 text-white shadow-md shadow-mtu-turquoise-500/30'
                      : 'bg-white/60 dark:bg-white/5 border border-mtu-navy-200 dark:border-white/10 text-mtu-navy-700 dark:text-mtu-gray-300 hover:bg-mtu-navy-50 dark:hover:bg-white/10'
                  )}
                  title="Aynı dersin ardışık oturumlarını birleştirip tek QR ile yoklama al"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {selectionMode === 'block' ? 'Blok Modu Açık' : 'Blok Yoklama'}
                </button>
              )}
              <Badge variant="primary" size="sm" className="bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white border-0">
                {t('attendance.sessionCount', { count: sessions.length })}
              </Badge>
            </div>
          </div>

          {sessions.length === 0 ? (
            <GlassCard variant="light" padding="lg">
              <EmptyState
                icon={Clock}
                title={t('attendance.noSessionsToStart')}
                description={t('attendance.noSessionsToStartDesc')}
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
                    selectable={selectionMode === 'block'}
                    selected={selectedTemplateIds.has(session.sessionTemplateId)}
                    disabledReason={selectionMode === 'block' ? computeDisabledReason(session) : null}
                    onToggle={() => handleToggleSelection(session.sessionTemplateId)}
                  />
                )
              )}
            </div>
          )}
        </motion.div>

        {}
        {upcomingExams.length > 0 && (
          <motion.div variants={itemVariants} className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-red-400 to-red-600 shadow-md shadow-red-500/15">
                  <FileText className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
                  {t('attendance.upcomingExamSessions')}
                </h2>
              </div>
              <Badge variant="error" size="sm" className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0">
                {upcomingExams.length} {t('exam.examCount')}
              </Badge>
            </div>

            <div className="space-y-3">
              {upcomingExams.map((exam, index) =>
                exam.hasActiveAttendance && exam.activeAttendanceSessionId ? (
                  <ActiveSessionCard
                    key={`exam-active-${exam.id}`}
                    sessionInfo={{
                      sessionTemplateId: exam.id,
                      courseId: exam.courseId,
                      courseName: `${exam.courseName} (${EXAM_TYPE_LABELS[exam.examType] || exam.examType})`,
                      courseCode: exam.courseCode,
                      classroomName: exam.classroomName,
                      buildingName: exam.buildingName,
                      sessionType: 'Theoretical' as const,
                      startTime: formatTime(exam.startDateTime),
                      endTime: formatTime(exam.endDateTime),
                      durationMinutes: exam.durationMinutes,
                      tolerance: 0,
                      canStart: false,
                      minutesUntilStart: 0,
                      hasActiveSession: true,
                      activeSessionId: exam.activeAttendanceSessionId,
                    }}
                  />
                ) : (
                  <ExamSessionCard
                    key={`exam-${exam.id}`}
                    exam={exam}
                    index={index}
                    onStart={() => setExamDurationModal(exam)}
                    reducedMotion={reducedMotion}
                  />
                )
              )}
            </div>
          </motion.div>
        )}

        {}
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
        {startExamMutation.isError && (startExamMutation.error as any)?.response?.status !== 409 && (
          <motion.div
            variants={itemVariants}
            className="p-4 rounded-xl bg-red-100/60 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-center"
            role="alert"
          >
            {startExamMutation.error instanceof Error
              ? startExamMutation.error.message
              : 'Sınav yoklaması başlatılırken bir hata oluştu'}
          </motion.div>
        )}
      </motion.div>

      {}
      <DurationModal
        isOpen={durationModalSession !== null}
        onClose={() => setDurationModalSession(null)}
        onConfirm={handleStartConfirm}
        session={durationModalSession}
        isStarting={startMutation.isPending}
      />

      {}
      <DurationModal
        isOpen={examDurationModal !== null}
        onClose={() => setExamDurationModal(null)}
        onConfirm={handleExamStartConfirm}
        session={examDurationModal ? {
          sessionTemplateId: examDurationModal.id,
          courseId: examDurationModal.courseId,
          courseName: examDurationModal.courseName,
          courseCode: examDurationModal.courseCode,
          classroomName: examDurationModal.classroomName,
          buildingName: examDurationModal.buildingName,
          sessionType: 'Theoretical' as const,
          startTime: formatTime(examDurationModal.startDateTime),
          endTime: formatTime(examDurationModal.endDateTime),
          durationMinutes: examDurationModal.durationMinutes,
          tolerance: 0,
          canStart: true,
          minutesUntilStart: 0,
          hasActiveSession: false,
        } : null}
        isStarting={startExamMutation.isPending}
      />

      <BlockSelectionModal
        open={blockModalOpen}
        selectedSessions={selectedSessions}
        isLoading={startBlockMutation.isPending}
        onConfirm={handleStartBlockConfirm}
        onClose={() => setBlockModalOpen(false)}
      />

      {selectionMode === 'block' && selectedTemplateIds.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30"
        >
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-br from-mtu-navy-800 to-mtu-navy-900 dark:from-mtu-navy-900 dark:to-black border border-mtu-turquoise-500/40 shadow-2xl shadow-mtu-turquoise-500/20">
            <div className="flex items-center gap-2 text-white">
              <Layers className="w-4 h-4 text-mtu-turquoise-400" />
              <span className="text-sm font-semibold">
                {selectedTemplateIds.size} oturum seçildi
              </span>
            </div>
            <Button
              variant="turquoise"
              size="sm"
              glow
              disabled={selectedTemplateIds.size < 2}
              onClick={() => setBlockModalOpen(true)}
            >
              {selectedTemplateIds.size < 2 ? 'En az 2 oturum seç' : 'Bloku Başlat'}
            </Button>
            <button
              type="button"
              onClick={() => setSelectedTemplateIds(new Set())}
              className="p-1.5 rounded-lg text-mtu-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Seçimi temizle"
            >
              <span className="text-xs">Temizle</span>
            </button>
          </div>
        </motion.div>
      )}
    </>
  );
}


interface SessionCardProps {
  session: UpcomingSession;
  index: number;
  onStart: () => void;
  reducedMotion: boolean;
  selectable?: boolean;
  selected?: boolean;
  disabledReason?: string | null;
  onToggle?: () => void;
}

function SessionCard({ session, index, onStart, reducedMotion, selectable, selected, disabledReason, onToggle }: SessionCardProps) {
  const navigate = useNavigate();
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
          {}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {}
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
                {}
                {session.isFinalized ? (
                  <Badge variant="secondary" size="xs">TAMAMLANDI</Badge>
                ) : !session.canStart && session.minutesUntilStart < 0 ? (
                  <Badge variant="secondary" size="xs">SÜRESİ DOLDU</Badge>
                ) : session.canStart ? (
                  <Badge variant="success" size="xs" dot dotPulse>HAZIR</Badge>
                ) : (
                  <Badge variant="warning" size="xs">BEKLİYOR</Badge>
                )}
                {}
                <Badge variant="outline" size="xs">
                  {session.courseCode}
                </Badge>
                {}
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

          {}
          <div className="flex items-center justify-between sm:justify-end gap-3 sm:flex-shrink-0">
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
            {selectable ? (
              <button
                type="button"
                onClick={onToggle}
                disabled={!!disabledReason}
                title={disabledReason ?? 'Bloka ekle / çıkar'}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                  selected
                    ? 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 text-white shadow-md'
                    : disabledReason
                      ? 'bg-mtu-gray-100 dark:bg-mtu-navy-800/50 text-mtu-gray-400 dark:text-mtu-gray-500 cursor-not-allowed'
                      : 'bg-white/60 dark:bg-white/5 border border-mtu-navy-200 dark:border-white/10 text-mtu-navy-700 dark:text-mtu-gray-300 hover:bg-mtu-navy-50 dark:hover:bg-white/10'
                )}
              >
                <span
                  className={cn(
                    'w-4 h-4 rounded border flex items-center justify-center text-[10px]',
                    selected ? 'bg-white border-white text-mtu-navy-700' : 'border-current'
                  )}
                >
                  {selected ? '✓' : ''}
                </span>
                {disabledReason ?? (selected ? 'Seçildi' : 'Seç')}
              </button>
            ) : session.hasActiveSession ? (
              <Button
                variant="turquoise"
                size="sm"
                onClick={() => navigate(`/teacher/session/${session.activeSessionId}`)}
              >
                Devam Et
              </Button>
            ) : session.canStart && !reducedMotion ? (
              <motion.div
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ repeat: 0, duration: 2, ease: 'easeInOut' }}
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


interface ExamSessionCardProps {
  exam: ExamSession;
  index: number;
  onStart: () => void;
  reducedMotion: boolean;
}

function ExamSessionCard({ exam, index, onStart, reducedMotion }: ExamSessionCardProps) {
  const now = getNow();
  const examStart = new Date(exam.startDateTime);
  const examEnd = new Date(exam.endDateTime);
  const isToday = exam.date === getLocalDateString(now);
  const isPast = examEnd < now;
  const isNow = examStart <= now && examEnd >= now;
  const minutesUntil = Math.round((examStart.getTime() - now.getTime()) / 60000);

  const canStart = isToday && !isPast && !exam.hasFinalizedAttendance && (minutesUntil <= 30 || isNow);

  const examTypeLabel = EXAM_TYPE_LABELS[exam.examType] || exam.examTypeName || exam.examType;

  const statusText = exam.hasFinalizedAttendance
    ? 'Sonuçlandırıldı'
    : isPast
      ? 'Süresi doldu'
      : isNow
        ? 'Şimdi başlatılabilir'
        : isToday && minutesUntil > 0
          ? `${minutesUntil} dk sonra`
          : new Date(exam.startDateTime).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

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
          'border-l-4 border-l-red-400 dark:border-l-red-500',
          (!canStart || exam.hasFinalizedAttendance) && 'opacity-60'
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {}
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {}
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold text-white shadow-md',
              exam.hasFinalizedAttendance
                ? 'bg-gradient-to-br from-mtu-navy-500 to-mtu-navy-600 shadow-mtu-navy-500/20'
                : isPast
                  ? 'bg-gradient-to-br from-mtu-navy-500 to-mtu-navy-600 shadow-mtu-navy-500/20'
                  : canStart
                    ? 'bg-gradient-to-br from-red-400 to-red-500 shadow-red-500/20'
                    : 'bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-500 shadow-mtu-gold-500/20'
            )}>
              {index + 1}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {}
                <Badge
                  variant="error"
                  size="xs"
                  className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0"
                >
                  SINAV - {examTypeLabel}
                </Badge>
                {}
                {exam.hasFinalizedAttendance ? (
                  <Badge variant="secondary" size="xs">SONUÇLANDIRILDI</Badge>
                ) : isPast ? (
                  <Badge variant="secondary" size="xs">SÜRESİ DOLDU</Badge>
                ) : canStart ? (
                  <Badge variant="success" size="xs" dot dotPulse>HAZIR</Badge>
                ) : (
                  <Badge variant="warning" size="xs">BEKLİYOR</Badge>
                )}
                {}
                <Badge variant="outline" size="xs">
                  {exam.courseCode}
                </Badge>
              </div>

              <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                {exam.courseName}
              </h3>

              <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                <span className="flex items-center gap-1.5">
                  <span className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/10">
                    <Calendar className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                  </span>
                  <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                    {new Date(exam.startDateTime).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/10">
                    <Clock className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                  </span>
                  <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                    {formatTime(exam.startDateTime)} - {formatTime(exam.endDateTime)}
                  </span>
                </span>
                {exam.classroomName && (
                  <span className="flex items-center gap-1.5">
                    <span className="p-1 rounded-md bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10">
                      <MapPin className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {exam.classroomName}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {}
          <div className="flex items-center justify-between sm:justify-end gap-3 sm:flex-shrink-0">
            <span
              className={cn(
                'text-sm whitespace-nowrap font-medium',
                isPast
                  ? 'text-mtu-navy-500 dark:text-mtu-navy-300'
                  : canStart
                    ? 'text-emerald-500 dark:text-emerald-400 font-bold'
                    : 'text-mtu-gold-600 dark:text-mtu-gold-400'
              )}
            >
              {statusText}
            </span>
            {canStart && !reducedMotion ? (
              <motion.div
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ repeat: 0, duration: 2, ease: 'easeInOut' }}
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
                disabled={!canStart}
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

