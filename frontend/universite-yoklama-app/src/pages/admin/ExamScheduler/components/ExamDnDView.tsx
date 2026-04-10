'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useCallback, useEffect } from 'react';
import { DndContext, DragOverlay, pointerWithin, type DragStartEvent, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core';
import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  AlertTriangle,
  GripVertical,
  Pencil,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { cn } from '@/utils/cn';

// Hooks
import { useExamDnDSchedule } from '../hooks/useExamDnDSchedule';

// Components
import ExamPalette from './ExamPalette';
import ExamDnDCalendarGrid from './ExamDnDCalendarGrid';
import ExamTimeAssignModal from './ExamTimeAssignModal';
import ExamConflictPanel from './ExamConflictPanel';
import ExamConflictReportModal from './ExamConflictReportModal';
import PrintableExamSchedule from './PrintableExamSchedule';

// Types
import { EXAM_TYPE_CONFIG } from '../types';
import type { ExamType, ExamDateRange, DraftExam, ScheduledExam } from '../types';
import type { Teacher } from '@/types/user.types';
import type { Classroom } from '@/types/classroom.types';

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

interface ExamDnDViewProps {
  semesterId: number;
  semesterName?: string;
  examType: ExamType;
  examDateRange: ExamDateRange;
  teachers: Teacher[];
  classrooms: Classroom[];
  onEditModeChange?: (isEditing: boolean) => void;
}

export default function ExamDnDView({
  semesterId,
  semesterName,
  examType,
  examDateRange,
  teachers,
  classrooms,
  onEditModeChange,
}: ExamDnDViewProps) {
  const { t } = useTranslation();
  const dnd = useExamDnDSchedule(semesterId, examType, examDateRange);

  // Notify parent of edit mode changes
  useEffect(() => {
  
    if (onEditModeChange) {
      onEditModeChange(dnd.isEditMode);
    }
  }, [dnd.isEditMode, onEditModeChange]);

  // Modal states
  const [showClearConfirm, setShowClearConfirm] = useState<'all' | 'unlocked' | null>(null);
  const [showConflictReport, setShowConflictReport] = useState(false);

  // DnD states
  const [activeExam, setActiveExam] = useState<DraftExam | ScheduledExam | null>(null);
  const [activeOverCellId, setActiveOverCellId] = useState<string | null>(null);

  // TimeAssign modal state
  const [timeAssignData, setTimeAssignData] = useState<{
    exam: DraftExam | ScheduledExam;
    date: string;
    timeSlot: string;
    isMove: boolean;
  } | null>(null);

  const typeConfig = EXAM_TYPE_CONFIG[examType];

  // ─── DnD HANDLERS ───────────────────────────────────────────────────────
  const handleDragStart = useCallback((event: DragStartEvent) => {
  
    const { active } = event;
    const data = active.data.current;

    if (data?.type === 'draft-exam') {
      setActiveExam(data.exam as DraftExam);
    } else if (data?.type === 'scheduled-exam') {
      setActiveExam(data.exam as ScheduledExam);
    }
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
  
    const { over } = event;
    if (over?.data.current?.type === 'calendar-cell') {
      setActiveOverCellId(over.id as string);
    } else {
      setActiveOverCellId(null);
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
  
      const { active, over } = event;

      setActiveExam(null);
      setActiveOverCellId(null);

      if (!over || over.data.current?.type !== 'calendar-cell') return;

      const activeData = active.data.current;
      const { date, timeSlot } = over.data.current as {
        date: string;
        timeSlot: string;
      };

      if (activeData?.type === 'draft-exam') {
        setTimeAssignData({
          exam: activeData.exam as DraftExam,
          date,
          timeSlot,
          isMove: false,
        });
      } else if (activeData?.type === 'scheduled-exam') {
        setTimeAssignData({
          exam: activeData.exam as ScheduledExam,
          date,
          timeSlot,
          isMove: true,
        });
      }
    },
    []
  );

  const handleDragCancel = useCallback(() => {
  
    setActiveExam(null);
    setActiveOverCellId(null);
  }, []);

  // ─── TIME ASSIGN HANDLERS ───────────────────────────────────────────────
  const handleTimeAssignConfirm = useCallback(
    (
      examTempId: string,
      date: string,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string,
      teacherId: number,
      teacherName: string
    ) => {
  
      if (timeAssignData?.isMove) {
        dnd.moveExam(examTempId, date, startTime, endTime, classroomId, classroomName, buildingName, teacherId, teacherName);
      } else {
        dnd.scheduleExam(examTempId, date, startTime, endTime, classroomId, classroomName, buildingName, teacherId, teacherName);
      }
      setTimeAssignData(null);
    },
    [timeAssignData, dnd]
  );

  // ─── ACTION HANDLERS ────────────────────────────────────────────────────
  const handleValidate = async () => {
    const result = await dnd.validateBatch();
    if (result && !result.isValid && result.conflicts.length > 0) {
      setShowConflictReport(true);
    }
  };

  const handleApply = async () => {
  
    await dnd.applyBatch();
  };

  // Counts
  return (
    <DndContext
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="space-y-5">
        {/* Loading existing exams */}
        {dnd.isLoadingExisting && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Spinner size="lg" />
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('exam.loadingExams')}
            </p>
          </div>
        )}

        {/* Main Content */}
        {!dnd.isLoadingExisting && (
          <>
            {/* Toolbar */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl bg-gradient-to-r from-white/90 to-blue-50/80 dark:from-white/10 dark:to-white/5 border border-mtu-navy-300/40 dark:border-white/10"
            >
              <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-4">
                {/* Actions */}
                {!dnd.isEditMode ? (
                  /* ── VIEW MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={dnd.enterEditMode}
                      disabled={dnd.isLoadingStatuses}
                    >
                      {t('common.edit')}
                    </Button>
                    <Button
                      variant="outline-turquoise"
                      size="sm"
                      onClick={() => window.print()}
                      disabled={dnd.scheduledCount === 0}
                    >
                      {t('exam.downloadProgram')}
                    </Button>
                  </div>
                ) : (
                  /* ── EDIT MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleValidate}
                      disabled={dnd.state.isValidating || !dnd.hasActionableExams}
                    >
                      {dnd.state.isValidating ? (
                        <>
                          <Spinner size="xs" variant="white" />
                          {t('exam.validating')}
                        </>
                      ) : (
                        t('exam.check')
                      )}
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleApply}
                      disabled={
                        dnd.state.isApplying ||
                        dnd.state.validationResult?.isValid !== true ||
                        !dnd.hasActionableExams
                      }
                    >
                      {dnd.state.isApplying ? (
                        <>
                          <Spinner size="xs" variant="white" />
                          {t('exam.applying')}
                        </>
                      ) : (
                        t('exam.approve')
                      )}
                    </Button>

                    {/* Clear Button */}
                    <Button
                      variant="action"
                      size="sm"
                      disabled={dnd.totalExams === 0}
                      onClick={() => setShowClearConfirm('all')}
                    >
                      {t('exam.clearAll')}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => dnd.exitEditMode(true)}
                      className="border-mtu-navy-300 dark:border-mtu-navy-500/40 text-mtu-navy-600 dark:text-mtu-navy-300 bg-mtu-navy-50/40 dark:bg-mtu-navy-700/20 hover:bg-mtu-navy-100/60 dark:hover:bg-mtu-navy-600/30"
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                )}

                <div className="hidden sm:block h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

                {/* Stats */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="navy" size="sm">
                    <ClipboardCheck className="w-3 h-3" />
                    {dnd.totalExams} {t('exam.examCount')}
                  </Badge>
                  <Badge variant="primary" size="sm">
                    <Clock className="w-3 h-3" />
                    {dnd.scheduledCount}/{dnd.totalExams} {t('exam.placed')}
                  </Badge>

                  {dnd.isEditMode && (
                    <Badge variant="orange" size="sm">
                      <Pencil className="w-3 h-3" />
                      {t('exam.editMode')}
                    </Badge>
                  )}

                  {!dnd.state.validationResult && dnd.state.isDirty && dnd.totalExams > 0 && (
                    <Badge variant="orange" size="sm">
                      <AlertTriangle className="w-3 h-3" />
                      {t('exam.validationPending')}
                    </Badge>
                  )}

                  {dnd.state.validationResult?.isValid === true && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/30">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {t('exam.validationSuccess')}
                      </span>
                    </div>
                  )}
                  {dnd.state.validationResult?.isValid === false && (
                    <button
                      onClick={() => setShowConflictReport(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200/60 dark:border-red-500/30 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                        {dnd.state.validationResult.conflictCount} {t('exam.conflict')}
                      </span>
                    </button>
                  )}
                  {dnd.hasConflicts && (
                    <Badge variant="warning" size="sm">
                      <AlertTriangle className="w-3 h-3" />
                      {dnd.state.conflicts.length} {t('exam.conflict')}
                    </Badge>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Edit Mode Banner */}
            {dnd.isEditMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-r from-mtu-turquoise-50/80 to-mtu-gold-50/40 dark:from-mtu-turquoise-500/10 dark:to-mtu-gold-500/5 border border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/20"
              >
                <div className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mtu-turquoise-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-mtu-turquoise-500" />
                </div>
                <span className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-turquoise-300">
                  Düzenleme modu aktif — değişikliklerinizi kaydetmek için <strong>{t('common.confirm')}</strong> butonuna basın veya <strong>{t('common.cancel')}</strong> ile çıkın.
                </span>
              </motion.div>
            )}

            {/* Conflict Panel */}
            <ExamConflictPanel
              conflicts={dnd.state.conflicts}
              onShowDetailReport={() => setShowConflictReport(true)}
              hasValidationConflicts={!!dnd.state.validationResult && !dnd.state.validationResult.isValid}
            />

            {/* Main Layout: Palette + Calendar */}
            <div
              className={cn(
                'flex flex-col lg:flex-row gap-5',
                dnd.isEditMode && 'ring-2 ring-mtu-turquoise-400/20 dark:ring-mtu-turquoise-500/10 rounded-2xl p-1'
              )}
              style={{ minHeight: '600px' }}
            >
              {/* Left: Exam Palette */}
              <GlassCard variant="light" padding="none" className="overflow-hidden">
                <ExamPalette
                  draftExams={dnd.state.draftExams}
                  scheduledExams={dnd.state.scheduledExams}
                  examType={examType}
                  isEditMode={dnd.isEditMode}
                  onUnschedule={dnd.unscheduleExam}
                  totalScheduled={dnd.scheduledCount}
                  totalUnscheduled={dnd.unscheduledCount}
                />
              </GlassCard>

              {/* Right: Calendar Grid */}
              <div className="flex-1 min-w-0">
                {dnd.totalExams > 0 || dnd.state.scheduledExams.length > 0 ? (
                  <ExamDnDCalendarGrid
                    examDays={dnd.examDays}
                    scheduledExams={dnd.state.scheduledExams}
                    conflicts={dnd.state.conflicts}
                    onUnschedule={dnd.unscheduleExam}
                    activeOverCellId={activeOverCellId}
                    isEditMode={dnd.isEditMode}
                    examType={examType}
                  />
                ) : (
                  <div
                    className={cn(
                      'flex flex-col items-center justify-center h-full min-h-[400px]',
                      'rounded-xl border-2 border-dashed',
                      'border-mtu-navy-200/30 dark:border-white/10',
                      'bg-white/30 dark:bg-white/5'
                    )}
                  >
                    <div className="p-4 rounded-full bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 mb-4">
                      <Calendar className="w-8 h-8 text-mtu-turquoise-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
                      {t('exam.startByAddingExam')}
                    </h3>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 text-center max-w-md">
                      {t('exam.startByAddingExamDesc')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Drag Overlay — ghost following cursor */}
      <DragOverlay dropAnimation={null}>
        {activeExam && (
          <div
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg',
              'border-2 backdrop-blur-md',
              'select-none pointer-events-none',
              typeConfig.bgClass,
              typeConfig.borderClass
            )}
          >
            <GripVertical className="w-3.5 h-3.5 text-mtu-gray-500" />
            <Badge variant="default" size="xs" className={`${typeConfig.bgClass} ${typeConfig.borderClass}`}>
              {typeConfig.label}
            </Badge>
            <span className="text-xs font-bold text-mtu-navy-900 dark:text-white">
              {activeExam.courseCode}
            </span>
            <span className="text-[11px] text-mtu-gray-600">
              {activeExam.courseName}
            </span>
          </div>
        )}
      </DragOverlay>

      {/* Modals */}
      <ExamTimeAssignModal
        isOpen={!!timeAssignData}
        onClose={() => setTimeAssignData(null)}
        exam={timeAssignData?.exam ?? null}
        date={timeAssignData?.date ?? ''}
        timeSlot={timeAssignData?.timeSlot ?? '09:00'}
        examType={examType}
        classrooms={classrooms}
        teachers={teachers}
        onConfirm={handleTimeAssignConfirm}
        checkConflicts={dnd.checkDropConflicts}
        isMove={timeAssignData?.isMove}
      />

      <ConfirmModal
        isOpen={showClearConfirm === 'all'}
        onClose={() => setShowClearConfirm(null)}
        onConfirm={() => {
  
          dnd.clearAll();
          setShowClearConfirm(null);
        }}
        title={t('exam.clearAll')}
        description={`${dnd.totalExams} ${t('exam.examCount')} — ${t('exam.confirmExitDesc')}`}
        confirmText={t('exam.clearAll')}
        cancelText={t('common.cancel')}
        variant="danger"
      />

      <ExamConflictReportModal
        isOpen={showConflictReport}
        onClose={() => setShowConflictReport(false)}
        validationResult={dnd.state.validationResult}
        examType={examType}
      />

      {dnd.state.scheduledExams.length > 0 && (
        <PrintableExamSchedule
          scheduledExams={dnd.state.scheduledExams}
          examType={examType}
          semesterName={semesterName}
        />
      )}
    </DndContext>
  );
}
