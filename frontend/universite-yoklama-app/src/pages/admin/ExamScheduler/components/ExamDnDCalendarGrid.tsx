'use client';


import { useMemo } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { X, AlertTriangle, MapPin, Clock, User } from 'lucide-react';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import { EXAM_TIME_SLOTS } from '../hooks/useExamDnDSchedule';
import type { ScheduledExam, ExamLocalConflict, ExamType } from '../types';
import type { ExamDay } from '../hooks/useExamDnDSchedule';

/** Slot heights — compact for empty slots, expanded for slots with placed exams */
const DEFAULT_SLOT_PX = 36;
const EXPANDED_SLOT_PX = 80;

// ═══════════════════════════════════════════════════════════════════════════════
// DROPPABLE CELL
// ═══════════════════════════════════════════════════════════════════════════════

function DroppableCell({
  date,
  timeSlot,
  isOver,
  height,
}: {
  date: string;
  timeSlot: string;
  isOver: boolean;
  height: number;
}) {
  const droppableId = `cell-${date}-${timeSlot}`;
  const { setNodeRef, isOver: cellIsOver } = useDroppable({
    id: droppableId,
    data: {
      type: 'calendar-cell',
      date,
      timeSlot,
    },
  });

  const active = isOver || cellIsOver;

  return (
    <div
      ref={setNodeRef}
      style={{ height: `${height}px` }}
      className={cn(
        'border-b border-r border-mtu-navy-200/30 dark:border-white/10',
        'transition-colors duration-200',
        active
          ? 'bg-mtu-turquoise-100/60 dark:bg-white/10 border-mtu-turquoise-400/50 shadow-inner'
          : 'hover:bg-mtu-navy-50/50 dark:hover:bg-white/5'
      )}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLACED EXAM BLOCK
// ═══════════════════════════════════════════════════════════════════════════════

function PlacedExamBlock({
  exam,
  hasConflict,
  conflictMessages,
  topPx,
  heightPx,
  onUnschedule,
  isEditMode,
  examType,
}: {
  exam: ScheduledExam;
  hasConflict: boolean;
  conflictMessages?: string[];
  topPx: number;
  heightPx: number;
  onUnschedule: (id: string) => void;
  isEditMode: boolean;
  examType: ExamType;
}) {
  const { t, dateLocale } = useTranslation();
  const disabled = !isEditMode;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `scheduled-exam-${exam.tempId}`,
    data: {
      type: 'scheduled-exam',
      exam,
    },
    disabled,
  });

  const style: React.CSSProperties = {
    position: 'absolute',
    top: `${topPx}px`,
    height: `${heightPx}px`,
    left: '2px',
    right: '2px',
    zIndex: isDragging ? 50 : 10,
  };

  const startDate = new Date(exam.startDateTime);
  const endDate = new Date(exam.endDateTime);
  const durationMin = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
  const startTimeStr = startDate.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });
  const endTimeStr = endDate.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });

  const titleText = [
    `${exam.courseCode} — ${exam.courseName}`,
    `${startTimeStr}-${endTimeStr} (${durationMin} dk)`,
    exam.teacherName,
    exam.classroomName && exam.buildingName ? `${exam.classroomName} (${exam.buildingName})` : exam.classroomName,
  ].filter(Boolean).join('\n');

  return (
    <div
      ref={setNodeRef}
      style={style}
      title={titleText}
      {...(disabled ? {} : listeners)}
      {...(disabled ? {} : attributes)}
      className={cn(
        'rounded-xl overflow-hidden',
        'select-none touch-none',
        'transition-all duration-300 ease-out relative',
        'px-3 py-2',
        isEditMode ? 'cursor-grab active:cursor-grabbing hover:scale-[1.02] hover:shadow-xl' : 'cursor-default opacity-90',
        'backdrop-blur-xl shadow-lg ring-1 ring-inset border-none',
        examType === 'Midterm' && 'bg-gradient-to-br from-[#12a7cd] to-[#0a2357]/90 dark:from-[#12a7cd] dark:to-[#0a2357]/90 text-white ring-white/30 shadow-[#12a7cd]/40',
        examType === 'Final' && 'bg-gradient-to-br from-mtu-navy-500 to-mtu-navy-800/90 dark:from-mtu-navy-600 dark:to-mtu-navy-900/90 text-white ring-white/30 shadow-mtu-navy-500/40',
        examType === 'Makeup' && 'bg-gradient-to-br from-mtu-gold-500 to-mtu-gold-700/90 dark:from-mtu-gold-500 dark:to-mtu-gold-800/90 text-white ring-white/30 shadow-mtu-gold-500/40',
        hasConflict &&
          'ring-2 ring-red-400/60 dark:ring-red-500/50 border-red-300 dark:border-red-500/50 shadow-md shadow-red-500/20 animate-pulse',
        isDragging && 'opacity-40 scale-95'
      )}
    >
      {/* Remove button */}
      {isEditMode && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onUnschedule(exam.tempId);
          }}
          className="absolute top-1.5 right-1.5 p-0.5 rounded-full bg-black/20 hover:bg-red-500/80 text-white/80 hover:text-white transition-colors z-20"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Conflict indicator */}
      {hasConflict && (
        <div className="absolute top-1.5 left-1.5 z-20 pointer-events-auto">
          <Tooltip
            variant="error"
            content={conflictMessages?.join(' | ') || t('exam.conflictFound')}
            position="right"
          >
            <AlertTriangle className="w-4 h-4 text-red-500 cursor-help" />
          </Tooltip>
        </div>
      )}

      {/* Content */}
      <div className="flex flex-col relative z-10 min-w-0 overflow-hidden gap-0.5 pr-6">
        <div className="flex items-center gap-2">
          <span className="font-bold truncate tracking-wide min-w-0 text-[13px] text-white drop-shadow-md">
            {exam.courseCode}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[12px] font-medium text-white/90 drop-shadow-sm">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{startTimeStr}-{endTimeStr}</span>
          <span className="text-white/60 ml-1">({durationMin} dk)</span>
        </div>

        {/* Teacher */}
        {exam.teacherName && (
          <div className="flex items-center gap-1 text-[12px] text-white/85 drop-shadow-sm">
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{exam.teacherName}</span>
          </div>
        )}

        {/* Classroom */}
        {exam.classroomName && (
          <div className="flex items-center gap-1 text-[12px] text-yellow-100 font-semibold drop-shadow-sm">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{exam.classroomName}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXAM DnD CALENDAR GRID
// ═══════════════════════════════════════════════════════════════════════════════

interface ExamDnDCalendarGridProps {
  examDays: ExamDay[];
  scheduledExams: ScheduledExam[];
  conflicts: ExamLocalConflict[];
  onUnschedule: (examTempId: string) => void;
  activeOverCellId?: string | null;
  isEditMode: boolean;
  examType: ExamType;
}

export default function ExamDnDCalendarGrid({
  examDays,
  scheduledExams,
  conflicts,
  onUnschedule,
  activeOverCellId,
  isEditMode,
  examType,
}: ExamDnDCalendarGridProps) {
  const { t } = useTranslation();

  // Conflict session IDs & messages
  const conflictExamIds = useMemo(() => {
  
    const ids = new Set<string>();
    for (const c of conflicts) {
      ids.add(c.exam1Id);
      ids.add(c.exam2Id);
    }
    return ids;
  }, [conflicts]);

  const conflictMessagesByExamId = useMemo(() => {
  
    const map = new Map<string, string[]>();
    for (const c of conflicts) {
      for (const eid of [c.exam1Id, c.exam2Id]) {
        if (!map.has(eid)) map.set(eid, []);
        map.get(eid)!.push(c.message);
      }
    }
    return map;
  }, [conflicts]);

  // Group exams by date
  const examsByDate = useMemo(() => {
  
    const map = new Map<string, ScheduledExam[]>();
    for (const day of examDays) {
      map.set(
        day.date,
        scheduledExams.filter((e) => {
  
          const examDate = new Date(e.startDateTime).toISOString().split('T')[0];
          return examDate === day.date;
        })
      );
    }
    return map;
  }, [examDays, scheduledExams]);

  // Time → slot index
  const timeToSlotIndex = (time: string): number => {
  
    const idx = EXAM_TIME_SLOTS.indexOf(time);
    if (idx >= 0) return idx;
    const parts = time.split(':').map(Number);
    const h = parts[0] ?? 8;
    const m = parts[1] ?? 0;
    return (h - 8) * 2 + (m >= 30 ? 1 : 0);
  };

  const getTimeFromDateTime = (dateTimeStr: string): string => {
    const d = new Date(dateTimeStr);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  // Dynamic slot heights: compact for empty slots, expanded for slots with exams
  const slotHeights = useMemo(() => {
    return EXAM_TIME_SLOTS.map((_slot, idx) => {
      const hasExam = scheduledExams.some((exam) => {
        const startIdx = timeToSlotIndex(getTimeFromDateTime(exam.startDateTime));
        const endIdx = timeToSlotIndex(getTimeFromDateTime(exam.endDateTime));
        return idx >= startIdx && idx < endIdx;
      });
      return hasExam ? EXPANDED_SLOT_PX : DEFAULT_SLOT_PX;
    });
  }, [scheduledExams]);

  const getCumulativeTop = (slotIndex: number): number => {
    let top = 0;
    for (let i = 0; i < slotIndex; i++) top += slotHeights[i];
    return top;
  };

  const getSpanHeight = (startIdx: number, spanSlots: number): number => {
    let h = 0;
    for (let i = startIdx; i < startIdx + spanSlots && i < slotHeights.length; i++) h += slotHeights[i];
    return h;
  };

  const dayCount = examDays.length;
  const gridCols = `64px repeat(${dayCount}, 1fr)`;

  if (dayCount === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] rounded-2xl border-2 border-dashed border-mtu-navy-300/40 dark:border-white/10 backdrop-blur-xl bg-white/40 dark:bg-[#0f172a]/40 shadow-sm">
        <p className="text-sm font-medium text-mtu-navy-600 dark:text-[#e8ca74]/80">
          {t('exam.noExamDateRange', { examType: '' })}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-mtu-navy-300/40 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-white/80 to-mtu-navy-50/30 dark:from-mtu-navy-900/80 dark:to-[#0f172a]/90">
      <div className="overflow-x-auto">
        <div style={{ minWidth: `${Math.max(800, dayCount * 120 + 64)}px` }}>
          {/* Header Row */}
          <div style={{ display: 'grid', gridTemplateColumns: gridCols }} className="border-b border-mtu-navy-300/40 dark:border-white/10">
            <div className="p-3 text-center text-xs font-black tracking-widest uppercase text-mtu-navy-700 dark:text-mtu-turquoise-300 bg-gradient-to-b from-mtu-navy-100/80 to-mtu-navy-50/50 dark:from-[#0f172a]/60 dark:to-[#020617]/40">
              {t('common.time')}
            </div>
            {examDays.map((day) => (
              <div
                key={day.date}
                className="p-3 text-center text-xs font-black tracking-widest uppercase text-[#0a2357] dark:text-[#e8ca74] bg-gradient-to-b from-mtu-navy-100/40 to-transparent dark:from-white/5 dark:to-transparent border-l border-mtu-navy-200/40 dark:border-white/10"
              >
                {day.label}
              </div>
            ))}
          </div>

          {/* Time Slots Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: gridCols }}>
            {/* Time labels column */}
            <div>
              {EXAM_TIME_SLOTS.map((slot, idx) => (
                <div
                  key={slot}
                  style={{ height: `${slotHeights[idx]}px` }}
                  className="flex items-center justify-end pr-3 text-[11px] font-bold text-mtu-navy-600 dark:text-[#e8ca74]/80 border-b border-r border-mtu-navy-200/40 dark:border-white/10 bg-mtu-navy-50/50 dark:bg-white/5"
                >
                  {slot}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {examDays.map((day) => {
  
              const dayExams = examsByDate.get(day.date) || [];

              return (
                <div key={day.date} className="relative border-l border-mtu-navy-200/40 dark:border-white/10">
                  {/* Drop cells */}
                  {EXAM_TIME_SLOTS.map((slot, slotIdx) => {
                    const cellId = `cell-${day.date}-${slot}`;
                    const isHighlighted = activeOverCellId === cellId;

                    return (
                      <DroppableCell
                        key={slot}
                        date={day.date}
                        timeSlot={slot}
                        isOver={isHighlighted}
                        height={slotHeights[slotIdx]}
                      />
                    );
                  })}

                  {/* Placed exams overlay */}
                  {dayExams.map((exam) => {
                    const startTime = getTimeFromDateTime(exam.startDateTime);
                    const endTime = getTimeFromDateTime(exam.endDateTime);
                    const topIdx = timeToSlotIndex(startTime);
                    const bottomIdx = timeToSlotIndex(endTime);
                    const spanSlots = Math.max(bottomIdx - topIdx, 1);

                    if (topIdx < 0 || topIdx >= EXAM_TIME_SLOTS.length) return null;

                    return (
                      <PlacedExamBlock
                        key={exam.tempId}
                        exam={exam}
                        hasConflict={conflictExamIds.has(exam.tempId)}
                        conflictMessages={conflictMessagesByExamId.get(exam.tempId)}
                        topPx={getCumulativeTop(topIdx)}
                        heightPx={Math.max(getSpanHeight(topIdx, spanSlots) - 2, DEFAULT_SLOT_PX - 2)}
                        onUnschedule={onUnschedule}
                        isEditMode={isEditMode}
                        examType={examType}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
