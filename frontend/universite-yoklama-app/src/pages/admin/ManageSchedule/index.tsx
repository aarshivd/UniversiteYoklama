'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import ScheduleFilters from './components/ScheduleFilters';
import WeeklyCalendar from './components/WeeklyCalendar';
import SessionDetailModal from './components/SessionDetailModal';
import CreateTemplateModal from './components/CreateTemplateModal';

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

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    courseId: undefined,
    teacherId: undefined,
    classroomId: undefined,
    sessionType: undefined,
  });

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState<CalendarSession | null>(null);
  const [deletingSession, setDeletingSession] = useState<CalendarSession | null>(null);
  const [createModalDefaults, setCreateModalDefaults] = useState<{
    dayOfWeek: number;
    hour: number;
  } | null>(null);

  // Fetch data
  const {
    sessions,
    courses,
    classrooms,
    teachers,
    isLoading,
    error,
    refetch,
  } = useManageSchedule(filters);

  // Handlers
  const handleSessionClick = (session: CalendarSession) => {
    setSelectedSession(session);
  };

  const handleCellClick = (dayOfWeek: number, hour: number) => {
    setCreateModalDefaults({ dayOfWeek, hour });
    setShowCreateModal(true);
  };

  const handleEdit = () => {
    // Edit functionality would be implemented here
    toast.info('Düzenleme özelliği yakında eklenecek');
    setSelectedSession(null);
  };

  const handleDelete = () => {
    setDeletingSession(selectedSession);
    setSelectedSession(null);
  };

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (templateId: number) => coursesApi.deleteSessionTemplate(templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      toast.success('Oturum şablonu silindi');
      setDeletingSession(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Oturum şablonu silinemedi');
    },
  });

  const handleConfirmDelete = () => {
    if (deletingSession?.templateId) {
      deleteMutation.mutate(deletingSession.templateId);
    }
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    setCreateModalDefaults(null);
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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <Calendar className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-400 mb-4">Program yüklenirken bir sorun oluştu.</p>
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
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Calendar className="w-7 h-7 text-mtu-turquoise-400" />
            Program Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Haftalık ders programını yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="info" size="md">
            {sessions.length} oturum
          </Badge>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Oturum
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <ScheduleFilters
            filters={filters}
            courses={courses}
            teachers={teachers}
            classrooms={classrooms}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Calendar */}
      <motion.div variants={itemVariants}>
        <WeeklyCalendar
          sessions={sessions}
          onSessionClick={handleSessionClick}
          onCellClick={handleCellClick}
        />
      </motion.div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Create Template Modal */}
      <CreateTemplateModal
        isOpen={showCreateModal}
        onClose={handleCloseCreateModal}
        onSuccess={handleCloseCreateModal}
        courses={courses}
        classrooms={classrooms}
        defaultDayOfWeek={createModalDefaults?.dayOfWeek}
        defaultHour={createModalDefaults?.hour}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingSession}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleConfirmDelete}
        title="Oturumu Sil"
        description={`"${deletingSession?.courseName}" dersinin bu oturum şablonunu silmek istediğinize emin misiniz?`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
