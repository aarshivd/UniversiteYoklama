'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ClipboardCheck, List, GripVertical, AlertTriangle, CalendarRange, Sparkles } from 'lucide-react';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { usersApi, classroomsApi } from '@/services/api';
import { useSelectedSemester } from '@/hooks/useSemesters';
import { useExamScheduler } from './hooks/useExamScheduler';
import { cn } from '@/utils/cn';

import ExamTypeTab from './components/ExamTypeTab';
import ExamListView from './components/ExamListView';
import ExamDnDView from './components/ExamDnDView';
import AutoCreatePreviewModal from './components/AutoCreatePreviewModal';
import { EXAM_TYPE_CONFIG } from './types';
import type { ExamType, ExamDateRange, Teacher, Classroom } from './types';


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


function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}


export default function ExamScheduler() {
  const { t } = useTranslation();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'dnd'>('list');
  const [activeExamType, setActiveExamType] = useState<ExamType>('Midterm');
  const [isEditingListOrDnD, setIsEditingListOrDnD] = useState(false);
  const [isAutoCreateOpen, setIsAutoCreateOpen] = useState(false);

  const {
    selectedSemesterId,
    selectedSemester,
    setSelectedSemesterId,
  } = useSelectedSemester();

  const { autoCreateExams, isAutoCreating } = useExamScheduler(
    selectedSemesterId ?? undefined,
    activeExamType,
  );

  const handleAutoCreateConfirm = useCallback(async () => {
    try {
      await autoCreateExams();
      setIsAutoCreateOpen(false);
    } catch {
      // toast handled in hook
    }
  }, [autoCreateExams]);

  const fetchData = useCallback(async () => {
  
    try {
      setIsLoading(true);
      const [teachersData, classroomsData] = await Promise.all([
        usersApi.getTeachers(),
        classroomsApi.getAll(),
      ]);
      setTeachers(teachersData.items);
      setClassrooms(classroomsData);
    } catch (err) {
      console.error('ExamScheduler fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
  
    fetchData();
  }, [fetchData]);

  const getExamDateRange = (): ExamDateRange | null => {
  
    if (!selectedSemester) return null;
    switch (activeExamType) {
      case 'Midterm':
        return selectedSemester.midtermStartDate && selectedSemester.midtermEndDate
          ? { startDate: selectedSemester.midtermStartDate, endDate: selectedSemester.midtermEndDate }
          : null;
      case 'Final':
        return selectedSemester.finalStartDate && selectedSemester.finalEndDate
          ? { startDate: selectedSemester.finalStartDate, endDate: selectedSemester.finalEndDate }
          : null;
      case 'Makeup':
        return selectedSemester.makeupStartDate && selectedSemester.makeupEndDate
          ? { startDate: selectedSemester.makeupStartDate, endDate: selectedSemester.makeupEndDate }
          : null;
    }
  };
  const examDateRange = getExamDateRange();
  const examTypeConfig = EXAM_TYPE_CONFIG[activeExamType];

  if (isLoading && !teachers.length && !classrooms.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.loading')}</p>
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
      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 shadow-lg">
                <ClipboardCheck className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {t('exam.title')}
                </h1>
                <p className="text-white/70 text-sm mt-0.5">
                  {t('exam.subtitle')}
                </p>
              </div>
            </div>

            {}
            <div className={cn("min-w-[220px]", isEditingListOrDnD && "opacity-50 pointer-events-none")}>
              <SemesterSelector
                value={selectedSemesterId}
                onChange={setSelectedSemesterId}
                showCurrentBadge
              />
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <ExamTypeTab
          activeType={activeExamType}
          onTypeChange={setActiveExamType}
          disabled={isEditingListOrDnD}
        />

        <div className="flex items-center gap-3">
          {selectedSemesterId && !isEditingListOrDnD && (
            <button
              onClick={() => setIsAutoCreateOpen(true)}
              disabled={isAutoCreating}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
                'bg-gradient-to-r from-mtu-orange-500 to-mtu-orange-600 text-white shadow-md shadow-mtu-orange-500/30',
                'hover:from-mtu-orange-600 hover:to-mtu-orange-700 hover:shadow-lg',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
              title={t('exam.autoCreatePreviewTitle')}
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">{t('exam.autoCreatePreviewTitle')}</span>
            </button>
          )}

        {}
        <div className="flex items-center gap-1 p-1.5 rounded-xl glass-light bg-mtu-navy-50/60 dark:bg-mtu-navy-800/40 border border-mtu-navy-200/40 dark:border-mtu-navy-600/30 shadow-sm">
          <button
            onClick={() => setViewMode('list')}
            disabled={isEditingListOrDnD}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
              isEditingListOrDnD && 'opacity-50 cursor-not-allowed pointer-events-none',
              viewMode === 'list'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/30'
                : 'text-mtu-navy-600 dark:text-mtu-gray-400 hover:text-mtu-navy-800 dark:hover:text-white hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
            )}
          >
            <List className="w-4 h-4" />
            {t('exam.listView')}
          </button>
          <button
            onClick={() => setViewMode('dnd')}
            disabled={isEditingListOrDnD}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
              isEditingListOrDnD && 'opacity-50 cursor-not-allowed pointer-events-none',
              viewMode === 'dnd'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/30'
                : 'text-mtu-navy-600 dark:text-mtu-gray-400 hover:text-mtu-navy-800 dark:hover:text-white hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
            )}
          >
            <GripVertical className="w-4 h-4" />
            {t('exam.dndView')}
          </button>
        </div>
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        {examDateRange ? (
          <div className={cn(
            'flex items-center gap-3 px-4 py-3 rounded-xl border',
            examTypeConfig.bgClass,
            examTypeConfig.borderClass
          )}>
            <CalendarRange className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-gray-300 shrink-0" />
            <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
              {examTypeConfig.label} {t('exam.examDateRange')}:
            </span>
            <Badge variant="default" size="sm">
              {formatDate(examDateRange.startDate)} - {formatDate(examDateRange.endDate)}
            </Badge>
          </div>
        ) : selectedSemester ? (
          <GlassCard variant="light" padding="sm">
            <div className="flex items-center gap-3 text-mtu-gold-600 dark:text-mtu-gold-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">
                {t('exam.noExamDateRange', { examType: examTypeConfig.label.toLowerCase() })}
              </p>
            </div>
          </GlassCard>
        ) : null}
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        {selectedSemesterId && examDateRange ? (
          viewMode === 'list' ? (
            <ExamListView
              semesterId={selectedSemesterId}
              semesterName={selectedSemester?.name}
              examType={activeExamType}
              examDateRange={examDateRange}
              teachers={teachers}
              classrooms={classrooms}
            />
          ) : (
            <ExamDnDView
              semesterId={selectedSemesterId}
              semesterName={selectedSemester?.name}
              examType={activeExamType}
              examDateRange={examDateRange}
              teachers={teachers}
              classrooms={classrooms}
              onEditModeChange={setIsEditingListOrDnD}
            />
          )
        ) : !selectedSemesterId ? (
          <GlassCard variant="light" padding="lg">
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardCheck className="w-12 h-12 text-mtu-navy-300 dark:text-mtu-navy-600 mb-4" />
              <h3 className="text-lg font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 mb-2">
                {t('exam.selectSemester')}
              </h3>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                {t('exam.selectSemesterDesc')}
              </p>
            </div>
          </GlassCard>
        ) : null}
      </motion.div>

      {selectedSemesterId && (
        <AutoCreatePreviewModal
          isOpen={isAutoCreateOpen}
          onClose={() => !isAutoCreating && setIsAutoCreateOpen(false)}
          semesterId={selectedSemesterId}
          semesterName={selectedSemester?.name}
          onConfirm={handleAutoCreateConfirm}
          isCreating={isAutoCreating}
        />
      )}
    </motion.div>
  );
}

