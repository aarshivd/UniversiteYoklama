'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Trash2,
  Edit2,
  Eye,
  CalendarSearch,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { useExamScheduler } from '../hooks/useExamScheduler';
import { EXAM_TYPE_CONFIG } from '../types';
import CreateExamModal from './CreateExamModal';
import EditExamModal from './EditExamModal';
import ExamDetailModal from './ExamDetailModal';
import PrintableExamSchedule from './PrintableExamSchedule';
import type { ExamType, ExamDateRange } from '../types';
import type { ExamSession } from '@/types/exam.types';
import type { Teacher } from '@/types/user.types';
import type { Classroom } from '@/types/classroom.types';

// =========================================================================
// TYPES
// =========================================================================

interface ExamListViewProps {
  semesterId: number;
  semesterName?: string;
  examType: ExamType;
  examDateRange: ExamDateRange;
  teachers: Teacher[];
  classrooms: Classroom[];
}

// =========================================================================
// ANIMATION VARIANTS
// =========================================================================

const listItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.3 },
  }),
};

// =========================================================================
// COMPONENT
// =========================================================================

export default function ExamListView({
  semesterId,
  semesterName,
  examType,
  examDateRange,
  teachers,
  classrooms,
}: ExamListViewProps) {
  const { t } = useTranslation();
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamSession | null>(null);
  const [viewingExam, setViewingExam] = useState<ExamSession | null>(null);
  const [deletingExam, setDeletingExam] = useState<ExamSession | null>(null);

  // Data hook
  const {
    exams,
    isLoading,
    courseStatuses,
    createExam,
    updateExam,
    deleteExam,
    isCreating,
    isDeleting,
  } = useExamScheduler(semesterId, examType);

  const typeConfig = EXAM_TYPE_CONFIG[examType];

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  const handleDelete = async () => {
  
    if (!deletingExam) return;
    try {
      await deleteExam(deletingExam.id);
      setDeletingExam(null);
    } catch {
      // Error handled by mutation
    }
  };

  // -----------------------------------------------------------------------
  // Formatted date helper
  // -----------------------------------------------------------------------

  const formatExamDate = (exam: ExamSession): string => {
  
    if (exam.date) {
      try {
        return new Date(exam.date).toLocaleDateString('tr-TR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      } catch {
        return exam.date;
      }
    }
    try {
      return new Date(exam.startDateTime).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const formatTimeRange = (exam: ExamSession): string => {
  
    const start = exam.startTime?.slice(0, 5) || '';
    const end = exam.endTime?.slice(0, 5) || '';
    if (start && end) return `${start} - ${end}`;
    return '';
  };

  // -----------------------------------------------------------------------
  // Loading state
  // -----------------------------------------------------------------------

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <>
      <GlassCard
        variant="default"
        shadow="sm"
        padding="md"
        className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20"
      >
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
              <Plus className="w-4 h-4 mr-1.5" />
              {t('exam.addExam')}
            </Button>
            {exams.length > 0 && (
              <Button variant="outline-turquoise" onClick={() => window.print()}>
                {t('exam.downloadProgram')}
              </Button>
            )}
          </div>

          <Badge variant="secondary" size="md">
            {exams.length} {t('exam.examCount')}
          </Badge>
        </div>

        {/* Exam list */}
        {exams.length === 0 ? (
          <EmptyState
            icon={CalendarSearch}
            title={t('exam.noExamsAdded')}
            description={t('exam.noExamsAddedDesc', { examType: typeConfig.label })}
            action={{
              label: t('exam.addExam'),
              onClick: () => setShowCreateModal(true),
            }}

          />
        ) : (
          <div className="space-y-2">
            {exams.map((exam, index) => (
              <motion.div
                key={exam.id}
                custom={index}
                variants={listItemVariants}
                initial="hidden"
                animate="visible"
                className={`
                  p-3 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2
                  ${typeConfig.bgClass} ${typeConfig.borderClass} border
                  hover:shadow-sm transition-shadow duration-200
                `}
              >
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-mtu-navy-900 dark:text-white">
                      {exam.courseCode}
                    </span>
                    <span className="text-mtu-navy-700 dark:text-mtu-gray-300">
                      {exam.courseName}
                    </span>
                  </div>
                  <div className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    {exam.teacherName && (
                      <>
                        <span>{exam.teacherName}</span>
                        <span className="text-mtu-gray-300 dark:text-mtu-gray-600">|</span>
                      </>
                    )}
                    <span>{exam.classroomName}</span>
                    {exam.buildingName && (
                      <span className="text-mtu-gray-400 dark:text-mtu-gray-500">
                        ({exam.buildingName})
                      </span>
                    )}
                    <span className="text-mtu-gray-300 dark:text-mtu-gray-600">|</span>
                    <span>{formatExamDate(exam)}</span>
                    <span className="text-mtu-gray-300 dark:text-mtu-gray-600">|</span>
                    <span>{formatTimeRange(exam)}</span>
                    {exam.durationMinutes > 0 && (
                      <span className="text-mtu-gray-400 dark:text-mtu-gray-500">
                        ({exam.durationMinutes} dk)
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setViewingExam(exam)}
                    title={t('common.details')}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingExam(exam)}
                    title={t('common.edit')}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingExam(exam)}
                    title={t('common.delete')}
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Create Modal */}
      <CreateExamModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        semesterId={semesterId}
        examType={examType}
        examDateRange={examDateRange}
        teachers={teachers}
        classrooms={classrooms}
        courseStatuses={courseStatuses}
        onSubmit={createExam}
        isLoading={isCreating}
      />

      {/* Edit Modal */}
      {editingExam && (
        <EditExamModal
          isOpen={true}
          onClose={() => setEditingExam(null)}
          exam={editingExam}
          examDateRange={examDateRange}
          teachers={teachers}
          classrooms={classrooms}
          onSubmit={(dto) => updateExam(editingExam.id, dto)}
          isLoading={false}
        />
      )}

      {/* Detail Modal */}
      {viewingExam && (
        <ExamDetailModal
          isOpen={true}
          onClose={() => setViewingExam(null)}
          exam={viewingExam}
          onEdit={() => {
  
            setEditingExam(viewingExam);
            setViewingExam(null);
          }}
          onDelete={() => {
  
            setDeletingExam(viewingExam);
            setViewingExam(null);
          }}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingExam}
        onClose={() => setDeletingExam(null)}
        onConfirm={handleDelete}
        title={t('exam.deleteExam')}
        description={
          deletingExam
            ? t('exam.deleteExamConfirm', {
                courseCode: deletingExam.courseCode,
                courseName: deletingExam.courseName,
                examType: EXAM_TYPE_CONFIG[deletingExam.examType]?.label || ''
              })
            : ''
        }
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant="danger"
        isLoading={isDeleting}
      />

      {exams.length > 0 && (
        <PrintableExamSchedule 
          scheduledExams={exams as any} 
          examType={examType} 
          semesterName={semesterName}
        />
      )}
    </>
  );
}
