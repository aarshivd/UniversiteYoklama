'use client';


import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { startOfWeek, addWeeks, subWeeks, addDays, format, isSameWeek } from 'date-fns';
import { tr } from 'date-fns/locale';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { coursesApi, sessionOverridesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import ScheduleFilters from './components/ScheduleFilters';
import WeeklyCalendar from './components/WeeklyCalendar';
import SessionDetailModal from './components/SessionDetailModal';
import CreateSingleSessionModal from './components/CreateSingleSessionModal';
import EditSessionModal from './components/EditSessionModal';

// Hook
import { useManageSchedule } from './hooks/useManageSchedule';

// Types
import type { CalendarSession, ScheduleFilters as FilterType } from './types';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function ManageSchedule() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    courseId: undefined,
    teacherId: undefined,
    classroomId: undefined,
    sessionType: undefined,
  });

  // Week navigation state (Monday start)
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );

  const isCurrentWeek = useMemo(
    () => isSameWeek(currentWeekStart, new Date(), { weekStartsOn: 1 }),
    [currentWeekStart]
  );

  const weekLabel = useMemo(() => {
  
    const weekEnd = addDays(currentWeekStart, 6);
    const startStr = format(currentWeekStart, 'd MMM', { locale: tr });
    const endStr = format(weekEnd, 'd MMM yyyy', { locale: tr });
    return `${startStr} - ${endStr}`;
  }, [currentWeekStart]);

  // Modal states
  const [showSingleSessionModal, setShowSingleSessionModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSession, setEditingSession] = useState<CalendarSession | null>(null);
  const [selectedSession, setSelectedSession] = useState<CalendarSession | null>(null);
  const [deletingSession, setDeletingSession] = useState<CalendarSession | null>(null);

  // Fetch data
  const {
    sessions,
    courses,
    classrooms,
    teachers,
    isLoading,
    error,
    refetch,
    examWeekInfo,
  } = useManageSchedule(filters, currentWeekStart);

  // Handlers
  const handleSessionClick = (session: CalendarSession) => {
  
    setSelectedSession(session);
  };

  const handleEdit = () => {
  
    if (selectedSession) {
      setEditingSession(selectedSession);
      setShowEditModal(true);
      setSelectedSession(null);
    }
  };

  const handleEditClose = () => {
  
    setShowEditModal(false);
    setEditingSession(null);
  };

  const handleDelete = () => {
  
    setDeletingSession(selectedSession);
    setSelectedSession(null);
  };

  // Week navigation handlers
  const goToPrevWeek = () => setCurrentWeekStart((prev) => subWeeks(prev, 1));
  const goToNextWeek = () => setCurrentWeekStart((prev) => addWeeks(prev, 1));
  const goToCurrentWeek = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  // Delete mutation - her iki oturum tipi için
  const deleteMutation = useMutation({
    mutationFn: (session: CalendarSession) => {
  
      if (session.isOneTime && session.singleSessionId) {
        return coursesApi.deleteSingleSession(session.singleSessionId);
      }
      if (session.templateId) {
        return coursesApi.deleteSessionTemplate(session.templateId);
      }
      throw new Error('Silinecek oturum bilgisi bulunamadı');
    },
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['session-overrides'] });
      toast.success('Oturum başarıyla silindi');
      setDeletingSession(null);
    },
    onError: (error: any) => {
  
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Oturum silinemedi');
    },
  });

  const handleConfirmDelete = () => {
  
    if (deletingSession) {
      deleteMutation.mutate(deletingSession);
    }
  };

  // Cancel mutation - template oturumunu bu hafta iptal et
  const cancelMutation = useMutation({
    mutationFn: async (session: CalendarSession) => {
  
      if (!session.templateId) throw new Error('Şablon bilgisi bulunamadı');

      // Zaten override varsa → güncelle (isCancelled: true)
      if (session.hasOverride && session.overrideId) {
        return sessionOverridesApi.update(session.overrideId, {
          isCancelled: true,
          notes: 'Bu hafta iptal edildi',
        });
      }

      // Override yoksa → yeni oluştur
      const dayOffset = session.dayOfWeek === 0 ? 6 : session.dayOfWeek - 1;
      const overrideDate = format(addDays(currentWeekStart, dayOffset), 'yyyy-MM-dd');

      return sessionOverridesApi.create({
        sessionTemplateId: session.templateId,
        overrideDate,
        isCancelled: true,
        notes: 'Bu hafta iptal edildi',
      });
    },
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['session-overrides'] });
      toast.success('Oturum bu hafta için iptal edildi');
      setSelectedSession(null);
    },
    onError: (error: any) => {
  
      const msg = error.response?.data?.message || error.message || 'Oturum iptal edilemedi';
      toast.error(msg);
    },
  });

  // Undo cancel - override'ı sil (soft delete)
  const undoCancelMutation = useMutation({
    mutationFn: async (session: CalendarSession) => {
  
      if (!session.overrideId) throw new Error('Override bilgisi bulunamadı');
      return sessionOverridesApi.delete(session.overrideId);
    },
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['session-overrides'] });
      toast.success('İptal geri alındı, oturum tekrar aktif');
      setSelectedSession(null);
    },
    onError: (error: any) => {
  
      const msg = error.response?.data?.message || error.message || 'İptal geri alınamadı';
      toast.error(msg);
    },
  });

  const handleCancel = () => {
  
    if (selectedSession) {
      cancelMutation.mutate(selectedSession);
    }
  };

  const handleUndoCancel = () => {
  
    if (selectedSession) {
      undoCancelMutation.mutate(selectedSession);
    }
  };

  // Loading state
  if (isLoading && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Program yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-500/10 flex items-center justify-center">
            <Calendar className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">Program yüklenirken bir sorun oluştu.</p>
          <Button variant="primary" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <Calendar className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Program Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Haftalık ders programını yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="primary" size="md">
            {sessions.length} oturum
          </Badge>
          {examWeekInfo.isExamWeek ? (
            <Button
              variant="primary"
              onClick={() => navigate('/admin/exam-scheduler')}
              className="bg-red-600 hover:bg-red-700"
            >
              <GraduationCap className="w-4 h-4 mr-1.5" />
              Ek Sınav
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => setShowSingleSessionModal(true)}
            >
              Ek Ders
            </Button>
          )}
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" shadow="sm" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <ScheduleFilters
            filters={filters}
            courses={courses}
            teachers={teachers}
            classrooms={classrooms}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Week Navigation */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToPrevWeek}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={goToNextWeek}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            {!isCurrentWeek && (
              <Button variant="outline-turquoise" size="sm" onClick={goToCurrentWeek}>
                Bu Hafta
              </Button>
            )}
          </div>
          <span className="text-sm font-bold text-mtu-navy-900 dark:text-white px-3 py-1.5 rounded-lg bg-mtu-navy-50 dark:bg-mtu-navy-800/30 border border-mtu-navy-200/50 dark:border-white/10">{weekLabel}</span>
        </div>
      </motion.div>

      {/* Exam Week Banner */}
      {examWeekInfo.isExamWeek && (
        <motion.div variants={itemVariants}>
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
            <GraduationCap className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                {examWeekInfo.examTypeLabel} Sınav Haftası
              </p>
              <p className="text-xs text-red-600/70 dark:text-red-400/70">
                Bu hafta sınav haftasıdır. Ek ders eklenemez, yalnızca ek sınav eklenebilir.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Calendar */}
      <motion.div variants={itemVariants}>
        <WeeklyCalendar
          sessions={sessions}
          onSessionClick={handleSessionClick}
          weekStartDate={currentWeekStart}
        />
      </motion.div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onCancel={handleCancel}
          onUndoCancel={handleUndoCancel}
        />
      )}

      {/* Single Session Modal */}
      <CreateSingleSessionModal
        isOpen={showSingleSessionModal}
        onClose={() => setShowSingleSessionModal(false)}
        onSuccess={() => setShowSingleSessionModal(false)}
        courses={courses}
        classrooms={classrooms}
        teachers={teachers}
      />

      {/* Edit Session Modal (Override) */}
      {editingSession && (
        <EditSessionModal
          isOpen={showEditModal}
          session={editingSession}
          onClose={handleEditClose}
          onSuccess={handleEditClose}
          classrooms={classrooms}
          courses={courses}
          teachers={teachers}
          weekStartDate={currentWeekStart}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingSession}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleConfirmDelete}
        title="Oturumu Sil"
        description={
          deletingSession?.isOneTime
            ? `"${deletingSession?.courseName}" dersinin tek seferlik oturumunu silmek istediğinize emin misiniz?`
            : `"${deletingSession?.courseName}" dersinin bu oturum şablonunu silmek istediğinize emin misiniz? Bu işlem tüm haftalardaki tekrarlayan oturumu kaldırır.`
        }
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
