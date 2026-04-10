'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { motion, AnimatePresence } from 'framer-motion';
import { useDraggable } from '@dnd-kit/core';
import {
  GripVertical,
  ClipboardCheck,
  CheckCircle2,
  User,
  Clock,
  MapPin,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import { EXAM_TYPE_CONFIG } from '../types';
import type { DraftExam, ScheduledExam, ExamType } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// DRAGGABLE DRAFT EXAM CARD
// ═══════════════════════════════════════════════════════════════════════════════

function DraggableExamCard({
  exam,
  isEditMode,
  examType,
}: {
  exam: DraftExam;
  isEditMode: boolean;
  examType: ExamType;
}) {
  const disabled = !isEditMode;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `draft-exam-${exam.tempId}`,
    data: {
      type: 'draft-exam',
      exam,
    },
    disabled,
  });

  const typeConfig = EXAM_TYPE_CONFIG[examType];

  return (
    <div
      ref={setNodeRef}
      {...(disabled ? {} : listeners)}
      {...(disabled ? {} : attributes)}
      className={cn(
        'group relative flex flex-col p-3 rounded-xl',
        'transition-all duration-300 ring-1 ring-inset select-none touch-none',
        disabled
          ? 'cursor-default opacity-60 bg-mtu-gray-50/30 dark:bg-mtu-gray-800/20 border border-mtu-gray-200/30 dark:border-white/5 ring-transparent'
          : cn(
              'cursor-grab active:cursor-grabbing hover:scale-[1.02] shadow-sm hover:shadow-md border-none',
              examType === 'Midterm' && 'bg-gradient-to-r from-[#12a7cd] to-[#12a7cd]/80 dark:from-[#12a7cd] dark:to-[#12a7cd]/90 text-white ring-white/30',
              examType === 'Final' && 'bg-gradient-to-r from-mtu-navy-500 to-mtu-navy-600/90 dark:from-mtu-navy-600 dark:to-mtu-navy-700/90 text-white ring-white/30',
              examType === 'Makeup' && 'bg-gradient-to-r from-mtu-gold-500 to-mtu-gold-600/80 dark:from-mtu-gold-500 dark:to-mtu-gold-600/90 text-white ring-white/30'
            ),
        isDragging && 'opacity-50 scale-95 z-50 shadow-xl'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5 relative z-10">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {!disabled && <GripVertical className="w-4 h-4 text-white/70 shrink-0 -ml-1" />}
            <h5 className={cn("font-bold truncate text-sm tracking-wide", disabled ? typeConfig.textClass : "text-white drop-shadow-sm")}>
              {exam.courseCode}
            </h5>
          </div>
          <p className={cn("text-[11px] truncate mt-0.5", disabled ? "text-mtu-gray-500 dark:text-mtu-gray-400" : "text-white/80 drop-shadow-sm ml-5")}>
            {exam.courseName}
          </p>
        </div>
        <Badge variant="default" className={cn('text-[10px] px-1.5 py-0 border shrink-0', disabled ? cn(typeConfig.bgClass, typeConfig.borderClass, typeConfig.textClass) : "bg-white/20 text-white border-white/30 backdrop-blur-md drop-shadow-sm font-bold")}>
          {typeConfig.label}
        </Badge>
      </div>

      <div className={cn("flex items-center gap-3 text-[10px]", disabled ? "text-mtu-gray-500 dark:text-mtu-gray-400" : "text-white/90 drop-shadow-sm ml-5")}>
        <div className="flex items-center gap-1">
          <User className={cn("w-3 h-3", disabled ? "text-mtu-turquoise-500" : "text-white")} />
          <span className="truncate max-w-[140px] font-medium">{exam.teacherName || '—'}</span>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCHEDULED EXAM CARD
// ═══════════════════════════════════════════════════════════════════════════════

function ScheduledExamCard({
  exam,
  isEditMode,
  examType,
  onUnschedule,
}: {
  exam: ScheduledExam;
  isEditMode: boolean;
  examType: ExamType;
  onUnschedule: () => void;
}) {
  const { t } = useTranslation();
  const typeConfig = EXAM_TYPE_CONFIG[examType];
  const startDate = new Date(exam.startDateTime);
  const timeStr = startDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const endTimeStr = new Date(exam.endDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = startDate.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });

  return (
    <div
      className={cn(
        'group flex flex-col p-3 rounded-xl border transition-all',
        typeConfig.bgClass,
        typeConfig.borderClass,
        isEditMode && 'hover:border-mtu-orange-200/50 dark:hover:border-mtu-orange-500/20'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CheckCircle2 className={cn("w-4 h-4 shrink-0", typeConfig.textClass)} />
          <h5 className={cn("font-bold truncate text-sm", typeConfig.textClass)}>
            {exam.courseCode}
          </h5>
        </div>
        
        {isEditMode && (
          <button
            onClick={onUnschedule}
            className="p-1 rounded bg-white dark:bg-mtu-navy-900 shadow-sm border border-mtu-gray-200 dark:border-white/10 text-mtu-gray-400 hover:text-red-500 hover:border-red-200 transition-colors shrink-0"
            title={t('exam.removeSchedule')}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="ml-5.5 space-y-1">
        <div className="flex items-center gap-2 text-[10px] text-mtu-navy-600 dark:text-mtu-gray-300">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-mtu-orange-400" />
            <span>{dateStr} · {timeStr} - {endTimeStr}</span>
          </div>
        </div>
        {exam.classroomName && (
          <div className="flex items-center gap-1 text-[10px] text-mtu-gray-500">
            <MapPin className="w-3 h-3 text-mtu-turquoise-400" />
            <span className="truncate">{exam.classroomName} {exam.buildingName ? `(${exam.buildingName})` : ''}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXAM PALETTE ROOT
// ═══════════════════════════════════════════════════════════════════════════════

interface ExamPaletteProps {
  draftExams: DraftExam[];
  scheduledExams: ScheduledExam[];
  examType: ExamType;
  isEditMode: boolean;
  onUnschedule: (tempId: string) => void;
  totalScheduled: number;
  totalUnscheduled: number;
}

export default function ExamPalette({
  draftExams,
  scheduledExams,
  examType,
  isEditMode,
  onUnschedule,
  totalScheduled,
  totalUnscheduled,
}: ExamPaletteProps) {
  const { t } = useTranslation();
  const typeConfig = EXAM_TYPE_CONFIG[examType];

  return (
    <div className="w-full lg:w-[22rem] shrink-0 flex flex-col h-auto lg:h-full max-h-[50vh] lg:max-h-[calc(100vh-10rem)] border-r border-mtu-navy-300/40 dark:border-white/10 bg-gradient-to-br from-white/90 to-mtu-navy-50/60 dark:from-mtu-navy-900/90 dark:to-[#0f172a]/80 backdrop-blur-2xl rounded-l-2xl overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-mtu-navy-300/40 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-md relative z-10 shadow-sm">
        <h3 className="text-base font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-mtu-turquoise-500" />
          {typeConfig.label} {t('exam.examsOf')}
        </h3>
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
          {t('exam.paletteDesc')}
        </p>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <Badge variant="orange" size="sm" className="font-semibold px-2 py-0.5 shadow-sm">
            {totalUnscheduled} {t('exam.waiting')}
          </Badge>
          <Badge variant="primary" size="sm" className="font-semibold px-2 py-0.5 shadow-sm">
            {totalScheduled} {t('exam.placed')}
          </Badge>
        </div>
      </div>

      {/* Lists */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-6">
        
        {/* Unscheduled (Draft) Exams */}
        {draftExams.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-mtu-navy-500 dark:text-mtu-gray-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-mtu-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.6)]"></span>
              {t('exam.unscheduled')}
            </h4>
            <div className="space-y-2">
              <AnimatePresence>
                {draftExams.map((exam) => (
                  <motion.div
                    key={exam.tempId}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <DraggableExamCard
                      exam={exam}
                      isEditMode={isEditMode}
                      examType={examType}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Scheduled Exams */}
        {scheduledExams.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-mtu-navy-500 dark:text-mtu-gray-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"></span>
              {t('exam.scheduled')}
            </h4>
            <div className="space-y-2">
              <AnimatePresence>
                {scheduledExams.map((exam) => (
                  <motion.div
                    key={exam.tempId}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ScheduledExamCard
                      exam={exam}
                      isEditMode={isEditMode}
                      examType={examType}
                      onUnschedule={() => onUnschedule(exam.tempId)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {draftExams.length === 0 && scheduledExams.length === 0 && (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4 h-full">
            <div className="w-16 h-16 rounded-full bg-mtu-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
              <ClipboardCheck className="w-8 h-8 text-mtu-gray-300 dark:text-mtu-gray-600" />
            </div>
            <p className="text-sm font-medium text-mtu-navy-800 dark:text-mtu-gray-200 mb-1">
              {t('exam.noCourseFound')}
            </p>
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('exam.noCourseFoundDesc')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
