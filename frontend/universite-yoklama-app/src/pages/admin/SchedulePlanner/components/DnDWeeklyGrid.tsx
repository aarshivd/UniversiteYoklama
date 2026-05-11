'use client';


import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { X, AlertTriangle } from 'lucide-react';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cn } from '@/utils/cn';
import ScheduleBlockCard from '@/components/molecules/ScheduleBlockCard';
import { SCHEDULE_BLOCK_HEIGHT_PX, SCHEDULE_BLOCK_GAP_PX } from '@/utils/scheduleBlockTheme';
import type { ScheduledSession, LocalConflict } from '../types';
import { DND_TIME_SLOTS, DND_DAYS } from '../types';


function DroppableCell({
  dayOfWeek,
  timeSlot,
  isOver,
}: {
  dayOfWeek: number;
  timeSlot: string;
  isOver: boolean;
}) {
  const droppableId = `cell-${dayOfWeek}-${timeSlot}`;
  const { setNodeRef, isOver: cellIsOver } = useDroppable({
    id: droppableId,
    data: {
      type: 'calendar-cell',
      dayOfWeek,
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


function PlacedSessionBlock({
  session,
  hasConflict,
  conflictMessages,
  topSlotIndex,
  stackOffset,
  onUnschedule,
  isLocked,
  isEditMode,
}: {
  session: ScheduledSession;
  hasConflict: boolean;
  conflictMessages?: string[];
  topSlotIndex: number;

  stackOffset: number;
  onUnschedule: (id: string) => void;
  isLocked: boolean;
  isEditMode: boolean;
}) {
  const disabled = isLocked || !isEditMode;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `scheduled-${session.tempId}`,
    data: {
      type: 'scheduled-session',
      session,
    },
    disabled,
  });

  const top = topSlotIndex * 36 + stackOffset;
  const style: React.CSSProperties = {
    position: 'absolute',
    top: `${top}px`,
    left: '2px',
    right: '2px',
    zIndex: isDragging ? 50 : 10,
    ...(transform ? { transform: CSS.Translate.toString(transform) } : {}),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative',
        hasConflict && 'animate-pulse',
        isDragging && 'z-[99]',
      )}
    >
      <ScheduleBlockCard
        type={session.sessionType === 'Practical' ? 'practical' : 'theoretical'}
        courseCode={session.courseCode}
        courseName={session.courseName}
        teacherName={session.teacherName}
        classroom={session.classroomName || '—'}
        timeRange={`${session.startTime}-${session.endTime}`}
        isLocked={isLocked}
        isDragging={isDragging}
        draggableHandleProps={disabled ? undefined : { ...listeners, ...attributes }}
        className={cn(
          hasConflict && 'ring-2 ring-red-400 shadow-[0_0_20px_rgba(239,68,68,0.6)]',
          isDragging && 'opacity-50',
        )}
      />

      {}
      {isEditMode && !isLocked && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onUnschedule(session.tempId);
          }}
          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/30 hover:bg-red-500/80 text-white/90 hover:text-white transition-colors z-20"
          aria-label="Oturumu kaldır"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {}
      {hasConflict && (
        <div className="absolute top-1 left-1 z-20 pointer-events-auto">
          <Tooltip
            variant="error"
            content={conflictMessages?.join(' | ') || 'Çakışma tespit edildi'}
            position="right"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 cursor-help drop-shadow" />
          </Tooltip>
        </div>
      )}
    </div>
  );
}


interface DnDWeeklyGridProps {
  scheduledSessions: ScheduledSession[];
  conflicts: LocalConflict[];
  onUnschedule: (sessionTempId: string) => void;
  activeOverCellId?: string | null;
  lockedCourseIds: Set<string>;
  isEditMode: boolean;
}

export default function DnDWeeklyGrid({
  scheduledSessions,
  conflicts,
  onUnschedule,
  activeOverCellId,
  lockedCourseIds,
  isEditMode,
}: DnDWeeklyGridProps) {
  const conflictSessionIds = useMemo(() => {
  
    const ids = new Set<string>();
    for (const c of conflicts) {
      ids.add(c.session1Id);
      ids.add(c.session2Id);
    }
    return ids;
  }, [conflicts]);

  const conflictMessagesBySessionId = useMemo(() => {
  
    const map = new Map<string, string[]>();
    for (const c of conflicts) {
      for (const sid of [c.session1Id, c.session2Id]) {
        if (!map.has(sid)) map.set(sid, []);
        map.get(sid)!.push(c.message);
      }
    }
    return map;
  }, [conflicts]);

  const sessionsByDay = useMemo(() => {
  
    const map = new Map<number, ScheduledSession[]>();
    for (const day of DND_DAYS) {
      map.set(
        day.value,
        scheduledSessions.filter((s) => s.dayOfWeek === day.value)
      );
    }
    return map;
  }, [scheduledSessions]);

  const timeToSlotIndex = (time: string): number => {
  
    const idx = DND_TIME_SLOTS.indexOf(time);
    if (idx >= 0) return idx;
    const parts = time.split(':').map(Number);
    const h = parts[0] ?? 8;
    const m = parts[1] ?? 0;
    return (h - 8) * 2 + (m >= 30 ? 1 : 0);
  };

  return (
    <div className="rounded-2xl border border-mtu-navy-300/40 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-white/80 to-blue-50/50 dark:from-mtu-navy-900/80 dark:to-[#0f172a]/90">
      {}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {}
          <div className="grid grid-cols-[64px_repeat(6,1fr)] border-b border-mtu-navy-300/40 dark:border-white/10">
            <div className="p-3 text-center text-xs font-black tracking-widest uppercase text-mtu-navy-700 dark:text-mtu-turquoise-300 bg-gradient-to-b from-mtu-navy-100/80 to-mtu-navy-50/50 dark:from-[#0f172a]/60 dark:to-[#020617]/40">
              Saat
            </div>
            {DND_DAYS.map((day) => (
              <div
                key={day.value}
                className="p-3 text-center text-xs font-black tracking-widest uppercase text-[#0a2357] dark:text-[#e8ca74] bg-gradient-to-b from-blue-100/60 to-transparent dark:from-white/5 dark:to-transparent border-l border-mtu-navy-200/40 dark:border-white/10"
              >
                {day.label}
              </div>
            ))}
          </div>

          {}
          <div className="grid grid-cols-[64px_repeat(6,1fr)]">
            {}
            <div>
              {DND_TIME_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="h-9 flex items-center justify-end pr-3 text-[11px] font-bold text-mtu-navy-600 dark:text-[#e8ca74]/80 border-b border-r border-mtu-navy-200/40 dark:border-white/10 bg-mtu-navy-50/50 dark:bg-white/5"
                >
                  {slot}
                </div>
              ))}
            </div>

            {}
            {DND_DAYS.map((day) => {
  
              const daySessions = sessionsByDay.get(day.value) || [];

              return (
                <div key={day.value} className="relative border-l border-mtu-navy-200/40 dark:border-white/10">
                  {}
                  {DND_TIME_SLOTS.map((slot) => {
  
                    const cellId = `cell-${day.value}-${slot}`;
                    const isHighlighted = activeOverCellId === cellId;

                    return (
                      <DroppableCell
                        key={slot}
                        dayOfWeek={day.value}
                        timeSlot={slot}
                        isOver={isHighlighted}
                      />
                    );
                  })}

                  {}
                  {(() => {
                    const stackCounter = new Map<number, number>();
                    return daySessions.map((session) => {
                      const topIdx = timeToSlotIndex(session.startTime);
                      if (topIdx < 0 || topIdx >= DND_TIME_SLOTS.length) return null;

                      const stackIdx = stackCounter.get(topIdx) ?? 0;
                      stackCounter.set(topIdx, stackIdx + 1);
                      const stackOffset = stackIdx * (SCHEDULE_BLOCK_HEIGHT_PX + SCHEDULE_BLOCK_GAP_PX);

                      return (
                        <PlacedSessionBlock
                          key={session.tempId}
                          session={session}
                          hasConflict={conflictSessionIds.has(session.tempId)}
                          conflictMessages={conflictMessagesBySessionId.get(session.tempId)}
                          topSlotIndex={topIdx}
                          stackOffset={stackOffset}
                          onUnschedule={onUnschedule}
                          isLocked={lockedCourseIds.has(session.courseTempId)}
                          isEditMode={isEditMode}
                        />
                      );
                    });
                  })()}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

