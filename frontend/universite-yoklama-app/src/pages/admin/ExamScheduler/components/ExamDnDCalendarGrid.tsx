'use client';


import { useMemo } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { X, AlertTriangle, MapPin, Clock, User } from 'lucide-react';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cn } from '@/utils/cn';
import { EXAM_TIME_SLOTS } from '../hooks/useExamDnDSchedule';
import type { ScheduledExam, ExamLocalConflict, ExamType } from '../types';
import type { ExamDay } from '../hooks/useExamDnDSchedule';

// ═══════════════════════════════════════════════════════════════════════════════
// DROPPABLE CELL
// ═══════════════════════════════════════════════════════════════════════════════

function DroppableCell({
  date,
  timeSlot,
  isOver,
}: {
  date: string;
  timeSlot: string;
  isOver: boolean;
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
      className={cn(
        'h-9 border-b border-r border-mtu-navy-200/30 dark:border-white/10',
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
  topSlotIndex,
  spanSlots,
  onUnschedule,
  isEditMode,
  examType,
}: {
  exam: ScheduledExam;
  hasConflict: boolean;
  conflictMessages?: string[];
  topSlotIndex: number;
  spanSlots: number;
  onUnschedule: (id: string) => void;
  isEditMode: boolean;
  examType: ExamType;
}) {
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
    top: `${topSlotIndex * 36}px`,
    height: `${Math.max(spanSlots, 1) * 36 - 2}px`,
    left: '2px',
    right: '2px',
    zIndex: isDragging ? 50 : 10,
  };

  const isCompact = spanSlots <= 1;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(disabled ? {} : listeners)}
      {...(disabled ? {} : attributes)}
      className={cn(
        'rounded-xl overflow-hidden',
        'select-none touch-none',
        'transition-all duration-300 ease-out relative',
        isCompact ? 'px-2 py-1' : 'px-3 py-2',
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
          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/20 hover:bg-red-500/80 text-white/80 hover:text-white transition-colors z-20"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Conflict indicator */}
      {hasConflict && (
        <div className="absolute top-1 left-1 z-20 pointer-events-auto">
          <Tooltip
            variant="error"
            content={conflictMessages?.join(' | ') || 'Çakışma tespit edildi'}
            position="right"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 cursor-help" />
          </Tooltip>
        </div>
      )}

      {/* Content */}
      <div className={cn('flex flex-col relative z-10 min-w-0 overflow-hidden', isCompact ? 'gap-0.5 pr-4' : 'gap-1 pr-6')}>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'font-bold truncate tracking-wide min-w-0',
              isCompact ? 'text-[11px]' : 'text-[12px]',
              'text-white drop-shadow-md'
            )}
          >
            {exam.courseCode}
          </span>
          {isCompact && (
            <span className="text-[9px] text-white/80 whitespace-nowrap drop-shadow-sm">
              {new Date(exam.startDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}-
              {new Date(exam.endDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        {!isCompact && (
          <div className="flex items-center gap-1 text-[11px] font-medium text-white/90 drop-shadow-sm">
            <Clock className="w-3 h-3 shrink-0" />
            {new Date(exam.startDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}-
            {new Date(exam.endDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}

        {spanSlots >= 2 && exam.teacherName && (
          <div className="flex items-center gap-1 text-[11px] text-white/80 drop-shadow-sm">
            <User className="w-3 h-3 shrink-0" />
            <span className="truncate">{exam.teacherName}</span>
          </div>
        )}

        {spanSlots >= 3 && exam.classroomName && (
          <div className="flex items-center gap-1 text-[11px] text-yellow-100 font-semibold drop-shadow-sm">
            <MapPin className="w-3 h-3 shrink-0" />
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

  const dayCount = examDays.length;
  const gridCols = `64px repeat(${dayCount}, 1fr)`;

  if (dayCount === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] rounded-2xl border-2 border-dashed border-mtu-navy-300/40 dark:border-white/10 backdrop-blur-xl bg-white/40 dark:bg-[#0f172a]/40 shadow-sm">
        <p className="text-sm font-medium text-mtu-navy-600 dark:text-[#e8ca74]/80">
          Sınav tarih aralığı bulunamadı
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
              Saat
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
              {EXAM_TIME_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="h-9 flex items-center justify-end pr-3 text-[11px] font-bold text-mtu-navy-600 dark:text-[#e8ca74]/80 border-b border-r border-mtu-navy-200/40 dark:border-white/10 bg-mtu-navy-50/50 dark:bg-white/5"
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
                  {EXAM_TIME_SLOTS.map((slot) => {
  
                    const cellId = `cell-${day.date}-${slot}`;
                    const isHighlighted = activeOverCellId === cellId;

                    return (
                      <DroppableCell
                        key={slot}
                        date={day.date}
                        timeSlot={slot}
                        isOver={isHighlighted}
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
                        topSlotIndex={topIdx}
                        spanSlots={spanSlots}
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
