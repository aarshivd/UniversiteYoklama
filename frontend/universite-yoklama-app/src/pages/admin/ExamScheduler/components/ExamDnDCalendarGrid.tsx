'use client';


import { useMemo } from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { X, AlertTriangle, Calendar } from 'lucide-react';
import { Tooltip } from '@/components/atoms/Tooltip';
import { GlassCard } from '@/components/molecules/GlassCard';
import ScheduleBlockCard from '@/components/molecules/ScheduleBlockCard';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import {
  SCHEDULE_BLOCK_HEIGHT_PX,
  SCHEDULE_BLOCK_GAP_PX,
  type ScheduleBlockType,
} from '@/utils/scheduleBlockTheme';
import type { ScheduledExam, ExamLocalConflict, ExamType } from '../types';
import type { ExamDay } from '../hooks/useExamDnDSchedule';

const HOUR_SLOTS = Array.from({ length: 13 }, (_, i) =>
  `${(i + 8).toString().padStart(2, '0')}:00`
);

const DEFAULT_HOUR_PX = 72;
const EXAM_BLOCK_PX = SCHEDULE_BLOCK_HEIGHT_PX;
const BLOCK_GAP_PX = SCHEDULE_BLOCK_GAP_PX;

function mapExamTypeToBlockType(examType: ExamType): ScheduleBlockType {
  if (examType === 'Final') return 'exam-final';
  if (examType === 'Makeup') return 'exam-makeup';
  return 'exam-midterm';
}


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
        'border-r border-b border-mtu-navy-200/40 dark:border-white/10',
        'transition-colors duration-200',
        active
          ? 'bg-mtu-turquoise-100/60 dark:bg-white/10 shadow-inner'
          : 'hover:bg-mtu-navy-50/50 dark:hover:bg-white/5'
      )}
    />
  );
}


function PlacedExamBlock({
  exam,
  hasConflict,
  conflictMessages,
  topPx,
  onUnschedule,
  isEditMode,
  examType,
}: {
  exam: ScheduledExam;
  hasConflict: boolean;
  conflictMessages?: string[];
  topPx: number;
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
    left: '4px',
    right: '4px',
    zIndex: isDragging ? 50 : 10,
  };

  const startDate = new Date(exam.startDateTime);
  const endDate = new Date(exam.endDateTime);
  const durationMin = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
  const startTimeStr = startDate.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit', hour12: false });
  const endTimeStr = endDate.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit', hour12: false });
  const blockType = mapExamTypeToBlockType(examType);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('relative', hasConflict && 'animate-pulse', isDragging && 'z-[99]')}
    >
      <ScheduleBlockCard
        type={blockType}
        courseCode={exam.courseCode}
        courseName={exam.courseName || '—'}
        teacherName={exam.teacherName || '—'}
        classroom={exam.classroomName || '—'}
        timeRange={`${startTimeStr}-${endTimeStr}`}
        examDurationMinutes={durationMin}
        isDragging={isDragging}
        draggableHandleProps={disabled ? undefined : { ...listeners, ...attributes }}
        className={cn(
          hasConflict && 'ring-2 ring-red-400/60 shadow-[0_0_20px_rgba(239,68,68,0.4)]',
          isDragging && 'opacity-50',
        )}
      />

      {}
      {isEditMode && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onUnschedule(exam.tempId);
          }}
          className="absolute top-1.5 right-1.5 p-0.5 rounded-full bg-black/30 hover:bg-red-500/80 text-white/90 hover:text-white transition-colors z-20"
          aria-label="Sınavı kaldır"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {}
      {hasConflict && (
        <div className="absolute top-1.5 left-1.5 z-20 pointer-events-auto">
          <Tooltip
            variant="error"
            content={conflictMessages?.join(' | ') || t('exam.conflictFound')}
            position="right"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 cursor-help drop-shadow" />
          </Tooltip>
        </div>
      )}
    </div>
  );
}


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

  const getMinutesFromDateTime = (dateTimeStr: string): number => {
    const d = new Date(dateTimeStr);
    return d.getHours() * 60 + d.getMinutes();
  };

  const { hourHeights, cumulativeBefore, stackIndexByExamId } = useMemo(() => {
    const dayStackCounts = new Map<string, number[]>();
    const stackMap = new Map<string, number>();

    for (const day of examDays) {
      dayStackCounts.set(day.date, Array(HOUR_SLOTS.length).fill(0));
    }

    const sortedExams = [...scheduledExams].sort((a, b) => {
      const ta = new Date(a.startDateTime).getTime();
      const tb = new Date(b.startDateTime).getTime();
      if (ta !== tb) return ta - tb;
      return a.tempId.localeCompare(b.tempId);
    });

    for (const exam of sortedExams) {
      const examDate = new Date(exam.startDateTime).toISOString().split('T')[0] ?? '';
      const counts = dayStackCounts.get(examDate);
      if (!counts) continue;
      const startMinutes = getMinutesFromDateTime(exam.startDateTime);
      const startHour = Math.floor((startMinutes - 8 * 60) / 60);
      if (startHour < 0 || startHour >= HOUR_SLOTS.length) continue;
      stackMap.set(exam.tempId, counts[startHour] ?? 0);
      counts[startHour] = (counts[startHour] ?? 0) + 1;
    }

    const heights = Array(HOUR_SLOTS.length).fill(DEFAULT_HOUR_PX);
    for (const counts of dayStackCounts.values()) {
      for (let h = 0; h < HOUR_SLOTS.length; h++) {
        const c = counts[h] ?? 0;
        if (c > 0) {
          const needed = c * EXAM_BLOCK_PX + (c + 1) * BLOCK_GAP_PX;
          if (needed > heights[h]) heights[h] = needed;
        }
      }
    }

    const cumulative = Array(HOUR_SLOTS.length).fill(0);
    for (let h = 1; h < HOUR_SLOTS.length; h++) {
      cumulative[h] = cumulative[h - 1] + heights[h - 1];
    }

    return {
      hourHeights: heights,
      cumulativeBefore: cumulative,
      stackIndexByExamId: stackMap,
    };
  }, [examDays, scheduledExams]);

  const dayCount = examDays.length;
  const gridCols = `80px repeat(${dayCount}, minmax(220px, 1fr))`;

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
    <GlassCard variant="colored" padding="none" className="overflow-hidden">
      {}
      <div className="p-4 border-b border-mtu-navy-100/30 dark:border-white/10 flex items-center gap-3">
        <Calendar className="w-5 h-5 text-mtu-turquoise-400" />
        <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">
          {t('exam.examCalendarTitle')}
        </h3>
      </div>

      {}
      <div className="overflow-x-auto">
        <div style={{ minWidth: `${Math.max(1100, dayCount * 220 + 80)}px` }}>
          {}
          <div
            style={{ display: 'grid', gridTemplateColumns: gridCols }}
            className="border-b border-mtu-navy-100/30 dark:border-white/10"
          >
            <div className="p-3 border-r border-mtu-navy-100/20 dark:border-white/10">
              <span className="text-xs text-mtu-gray-500">{t('common.time')}</span>
            </div>
            {examDays.map((day, idx) => {
              const parts = day.label.trim().split(/\s+/);
              const dayAbbrev = parts[parts.length - 1] ?? '';
              const fullDayName = FULL_DAY_NAMES[day.dayOfWeek] ?? '';
              return (
                <div
                  key={day.date}
                  className={cn(
                    'p-3 text-center border-r border-mtu-navy-200/50 dark:border-white/15 last:border-r-0',
                    idx % 2 === 1 && 'bg-mtu-navy-50/30 dark:bg-white/[0.02]'
                  )}
                >
                  <span className="text-sm font-medium text-mtu-navy-800 dark:text-white">
                    {dayAbbrev}
                    <span className="ml-1 text-mtu-gray-500 dark:text-mtu-gray-400 font-normal">
                      {day.shortLabel}
                    </span>
                  </span>
                  <p className="text-xs text-mtu-gray-500 hidden sm:block">{fullDayName}</p>
                </div>
              );
            })}
          </div>

          {}
          <div style={{ display: 'grid', gridTemplateColumns: gridCols }}>
            {}
            <div>
              {HOUR_SLOTS.map((hour, hIdx) => (
                <div
                  key={hour}
                  style={{ height: `${hourHeights[hIdx]}px` }}
                  className="flex items-center justify-center font-mono text-xs text-mtu-gray-500 dark:text-mtu-gray-400 border-r border-b border-mtu-navy-200/50 dark:border-white/15"
                >
                  {hour}
                </div>
              ))}
            </div>

            {}
            {examDays.map((day, idx) => {
              const dayExams = examsByDate.get(day.date) || [];

              return (
                <div
                  key={day.date}
                  className={cn(
                    'relative border-r border-mtu-navy-200/50 dark:border-white/15 last:border-r-0',
                    idx % 2 === 1 && 'bg-mtu-navy-50/30 dark:bg-white/[0.02]'
                  )}
                >
                  {}
                  {HOUR_SLOTS.map((hour, hIdx) => {
                    const cellId = `cell-${day.date}-${hour}`;
                    const isHighlighted = activeOverCellId === cellId;

                    return (
                      <DroppableCell
                        key={hour}
                        date={day.date}
                        timeSlot={hour}
                        isOver={isHighlighted}
                        height={hourHeights[hIdx]}
                      />
                    );
                  })}

                  {}
                  {dayExams.map((exam) => {
                    const startMinutes = getMinutesFromDateTime(exam.startDateTime);
                    const startHour = Math.floor((startMinutes - 8 * 60) / 60);
                    if (startHour < 0 || startHour >= HOUR_SLOTS.length) return null;

                    const startMinuteInHour = (startMinutes - 8 * 60) % 60;
                    const rowHeight = hourHeights[startHour] ?? DEFAULT_HOUR_PX;
                    const stackIndex = stackIndexByExamId.get(exam.tempId) ?? 0;
                    const minuteOffset = (startMinuteInHour / 60) * rowHeight;
                    const stackOffset = stackIndex * (EXAM_BLOCK_PX + BLOCK_GAP_PX);
                    const topPx = (cumulativeBefore[startHour] ?? 0) + BLOCK_GAP_PX + Math.max(minuteOffset, stackOffset);

                    return (
                      <PlacedExamBlock
                        key={exam.tempId}
                        exam={exam}
                        hasConflict={conflictExamIds.has(exam.tempId)}
                        conflictMessages={conflictMessagesByExamId.get(exam.tempId)}
                        topPx={topPx}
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

      {}
      <div className="p-4 border-t border-mtu-navy-100/30 dark:border-white/10 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#12a7cd] ring-2 ring-[#12a7cd]/20" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('exam.legendMidterm')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-navy-600 ring-2 ring-mtu-navy-300/30" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('exam.legendFinal')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-mtu-gold-500 ring-2 ring-mtu-gold-200/40" />
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('exam.legendMakeup')}
          </span>
        </div>
        <div className="ml-auto text-xs text-mtu-gray-500">
          {t('exam.scheduledCount', { count: String(scheduledExams.length) })}
        </div>
      </div>
    </GlassCard>
  );
}

const FULL_DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

