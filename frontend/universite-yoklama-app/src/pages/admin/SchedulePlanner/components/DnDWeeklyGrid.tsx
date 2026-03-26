'use client';

import { useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { X, AlertTriangle, MapPin, Clock, User, Lock } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cn } from '@/utils/cn';
import type { ScheduledSession, LocalConflict } from '../types';
import { DND_TIME_SLOTS, DND_DAYS } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// DROPPABLE CELL
// ═══════════════════════════════════════════════════════════════════════════════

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
        'h-8 border-b border-r border-mtu-navy-100/20 dark:border-white/5',
        'transition-colors duration-150',
        active &&
          'bg-mtu-turquoise-100/40 dark:bg-mtu-turquoise-500/15 border-mtu-turquoise-300/50'
      )}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLACED SESSION BLOCK
// ═══════════════════════════════════════════════════════════════════════════════

function PlacedSessionBlock({
  session,
  hasConflict,
  conflictMessages,
  topSlotIndex,
  spanSlots,
  onUnschedule,
  isLocked,
  isEditMode,
}: {
  session: ScheduledSession;
  hasConflict: boolean;
  conflictMessages?: string[];
  topSlotIndex: number;
  spanSlots: number;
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

  const style: React.CSSProperties = {
    position: 'absolute',
    top: `${topSlotIndex * 32}px`, // h-8 = 32px
    height: `${Math.max(spanSlots, 1) * 32 - 2}px`,
    left: '2px',
    right: '2px',
    zIndex: isDragging ? 50 : 10,
    ...(transform ? { transform: CSS.Translate.toString(transform) } : {}),
  };

  const isTheoretical = session.sessionType === 'Theoretical';
  const isCompact = spanSlots <= 1;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(disabled ? {} : listeners)}
      {...(disabled ? {} : attributes)}
      className={cn(
        'rounded-lg overflow-hidden',
        'border shadow-sm',
        'select-none touch-none',
        'transition-shadow duration-150',
        isCompact ? 'px-1.5 py-0.5' : 'px-2 py-1.5',
        isLocked
          ? cn(
              'cursor-default',
              isTheoretical
                ? 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/8 border-mtu-gold-300/50 dark:border-mtu-gold-500/20'
                : 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/8 border-mtu-gold-300/50 dark:border-mtu-gold-500/20',
              'opacity-70'
            )
          : cn(
              isEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
              isTheoretical
                ? 'bg-mtu-turquoise-100/90 dark:bg-mtu-turquoise-500/20 border-mtu-turquoise-300/70 dark:border-mtu-turquoise-500/40 hover:shadow-md hover:shadow-mtu-turquoise-500/15'
                : 'bg-mtu-orange-100/90 dark:bg-mtu-orange-500/20 border-mtu-orange-300/70 dark:border-mtu-orange-500/40 hover:shadow-md hover:shadow-mtu-orange-500/15'
            ),
        hasConflict &&
          'ring-2 ring-red-400/60 dark:ring-red-500/50 border-red-300 dark:border-red-500/50 shadow-md shadow-red-500/20 animate-pulse',
        isDragging && 'opacity-40 scale-95'
      )}
    >
      {/* Remove button — only for unlocked in edit mode */}
      {isEditMode && !isLocked && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onUnschedule(session.tempId);
          }}
          className="absolute top-1 right-1 p-0.5 rounded-full bg-white/70 dark:bg-mtu-navy-800/70 hover:bg-red-100 dark:hover:bg-red-500/20 text-mtu-gray-400 hover:text-red-500 transition-colors z-20"
        >
          <X className="w-3 h-3" />
        </button>
      )}

      {/* Lock icon for locked sessions */}
      {isLocked && (
        <div className="absolute top-1 right-1 z-20">
          <Lock className="w-3 h-3 text-mtu-gray-400" />
        </div>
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

      {/* Content — adaptive sizing based on span */}
      <div className={cn('flex flex-col overflow-hidden', isCompact ? 'gap-0 pr-4' : 'gap-0.5 pr-5')}>
        <div className="flex items-center gap-1">
          <span className={cn(
            'font-bold truncate',
            isCompact ? 'text-[9px]' : 'text-[11px]',
            isLocked ? 'text-mtu-gray-500 dark:text-mtu-gray-400' : 'text-mtu-navy-900 dark:text-white'
          )}>
            {session.courseCode}
          </span>
          <Badge
            variant={isTheoretical ? 'primary' : 'warning'}
            size="xs"
            className={cn(isCompact ? '!text-[7px] !px-0.5 !py-0' : '!text-[9px] !px-1 !py-0')}
          >
            {isTheoretical ? 'T' : 'U'}
          </Badge>
        </div>

        {spanSlots >= 2 && (
          <div className={cn(
            'flex items-center gap-1 text-[10px]',
            isLocked ? 'text-mtu-gray-400' : 'text-mtu-gray-600 dark:text-mtu-gray-400'
          )}>
            <Clock className="w-2.5 h-2.5 shrink-0" />
            {session.startTime}-{session.endTime}
          </div>
        )}

        {spanSlots >= 3 && (
          <div className={cn(
            'flex items-center gap-1 text-[10px]',
            isLocked ? 'text-mtu-gray-400' : 'text-mtu-gray-500 dark:text-mtu-gray-500'
          )}>
            <User className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{session.teacherName}</span>
          </div>
        )}

        {spanSlots >= 4 && session.classroomName && (
          <div className={cn(
            'flex items-center gap-1 text-[10px]',
            isLocked ? 'text-mtu-gray-400' : 'text-mtu-gray-500 dark:text-mtu-gray-500'
          )}>
            <MapPin className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{session.classroomName}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DnD WEEKLY GRID
// ═══════════════════════════════════════════════════════════════════════════════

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
  // Çakışmalı oturum ID'leri ve mesajları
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

  // Her gün için oturumları grupla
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

  // Zaman → slot index
  const timeToSlotIndex = (time: string): number => {
    const idx = DND_TIME_SLOTS.indexOf(time);
    if (idx >= 0) return idx;
    // Fallback: hesapla
    const parts = time.split(':').map(Number);
    const h = parts[0] ?? 8;
    const m = parts[1] ?? 0;
    return (h - 8) * 2 + (m >= 30 ? 1 : 0);
  };

  return (
    <div className="rounded-xl border border-mtu-navy-200/40 dark:border-mtu-turquoise-500/15 glass-light bg-gradient-to-br from-white/70 to-mtu-navy-50/30 dark:from-mtu-navy-800/40 dark:to-mtu-navy-900/30 shadow-sm overflow-hidden">
      {/* Scrollable container */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Header Row */}
          <div className="grid grid-cols-[64px_repeat(6,1fr)] border-b border-mtu-navy-200/40 dark:border-white/10">
            <div className="p-2.5 text-center text-xs font-bold text-mtu-navy-600 dark:text-mtu-turquoise-300 bg-gradient-to-b from-mtu-navy-100/60 to-mtu-navy-50/30 dark:from-mtu-navy-800/60 dark:to-mtu-navy-800/30">
              Saat
            </div>
            {DND_DAYS.map((day) => (
              <div
                key={day.value}
                className="p-2.5 text-center text-xs font-bold text-mtu-turquoise-700 dark:text-mtu-turquoise-300 bg-gradient-to-b from-mtu-turquoise-100/50 to-mtu-turquoise-50/20 dark:from-mtu-turquoise-500/15 dark:to-mtu-turquoise-500/5 border-l border-mtu-navy-100/20 dark:border-white/5"
              >
                {day.label}
              </div>
            ))}
          </div>

          {/* Time Slots Grid */}
          <div className="grid grid-cols-[64px_repeat(6,1fr)]">
            {/* Time labels column */}
            <div>
              {DND_TIME_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="h-8 flex items-center justify-end pr-2 text-[10px] font-medium text-mtu-navy-500 dark:text-mtu-turquoise-400/70 border-b border-r border-mtu-navy-100/20 dark:border-white/5 bg-mtu-navy-50/40 dark:bg-mtu-navy-800/40"
                >
                  {slot}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {DND_DAYS.map((day) => {
              const daySessions = sessionsByDay.get(day.value) || [];

              return (
                <div key={day.value} className="relative border-l border-mtu-navy-100/20 dark:border-white/5">
                  {/* Drop cells */}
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

                  {/* Placed sessions overlay — skip out-of-range sessions */}
                  {daySessions.map((session) => {
                    const topIdx = timeToSlotIndex(session.startTime);
                    const bottomIdx = timeToSlotIndex(session.endTime);
                    const spanSlots = Math.max(bottomIdx - topIdx, 1);

                    // Saat aralığı dışındaki oturumları grid'de gösterme
                    if (topIdx < 0 || topIdx >= DND_TIME_SLOTS.length) return null;

                    return (
                      <PlacedSessionBlock
                        key={session.tempId}
                        session={session}
                        hasConflict={conflictSessionIds.has(session.tempId)}
                        conflictMessages={conflictMessagesBySessionId.get(session.tempId)}
                        topSlotIndex={topIdx}
                        spanSlots={spanSlots}
                        onUnschedule={onUnschedule}
                        isLocked={lockedCourseIds.has(session.courseTempId)}
                        isEditMode={isEditMode}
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
