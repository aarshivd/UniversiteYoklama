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
    top: `${topSlotIndex * 36}px`, // h-9 = 36px
    height: `${Math.max(spanSlots, 1) * 36 - 2}px`,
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
        'rounded-xl overflow-hidden',
        'select-none touch-none',
        'transition-all duration-300 ease-out',
        isCompact ? 'px-2 py-1' : 'px-3 py-2',
        isLocked
          ? cn(
              'cursor-default opacity-95 backdrop-blur-xl relative ring-1 ring-inset',
              isTheoretical
                ? 'bg-gradient-to-br from-[#12a7cd]/80 to-[#0a2357]/80 dark:from-[#12a7cd]/60 dark:to-[#0a2357]/70 ring-[#e8ca74]/50 shadow-sm'
                : 'bg-gradient-to-br from-[#eb8f3b]/80 to-[#7f1d1d]/80 dark:from-[#eb8f3b]/60 dark:to-[#7f1d1d]/70 ring-[#e8ca74]/50 shadow-sm'
            )
          : cn(
              isEditMode ? 'cursor-grab active:cursor-grabbing hover:scale-[1.02] hover:shadow-xl' : 'cursor-default',
              'backdrop-blur-xl shadow-lg relative ring-1 ring-inset',
              isTheoretical
                ? 'bg-gradient-to-br from-[#12a7cd] to-[#0a2357]/90 dark:from-[#12a7cd] dark:to-[#0a2357]/90 text-white border-none ring-white/30 shadow-[#12a7cd]/40'
                : 'bg-gradient-to-br from-[#eb8f3b] to-[#991b1b]/90 dark:from-[#eb8f3b] dark:to-[#991b1b]/90 text-white border-none ring-white/30 shadow-[#eb8f3b]/40'
            ),
        hasConflict &&
          'ring-2 ring-red-400 dark:ring-red-500 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse',
        isDragging && 'opacity-50 scale-95 z-[99]'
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
          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/20 hover:bg-red-500/80 text-white/80 hover:text-white transition-colors z-20"
        >
          <X className="w-3.5 h-3.5" />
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
      <div className={cn('flex flex-col relative z-10 min-w-0 overflow-hidden', isCompact ? 'gap-0 pr-4' : 'gap-0.5 pr-6')}>
        <div className="flex items-center gap-1 min-w-0">
          <span className={cn(
            'font-bold truncate tracking-wide',
            isCompact ? 'text-[11px]' : 'text-[12px]',
            isLocked ? 'text-white drop-shadow-sm' : 'text-white drop-shadow-md'
          )}>
            {session.courseCode}
          </span>
          {!isCompact && (
            <Badge
              variant={isTheoretical ? 'primary' : 'warning'}
              size="xs"
              className="!text-[9px] !px-1.5 tracking-wider bg-white/20 text-white border-white/30 backdrop-blur-sm shadow-sm shrink-0"
            >
              {isTheoretical ? 'T' : 'U'}
            </Badge>
          )}
          <span className={cn(
            'whitespace-nowrap drop-shadow-sm shrink-0',
            isCompact ? 'text-[10px] text-white/80' : 'hidden'
          )}>
            {session.startTime}-{session.endTime}
          </span>
        </div>

        {!isCompact && (
          <div className={cn(
            'flex items-center gap-1 text-[11px] font-medium',
            isLocked ? 'text-white/90' : 'text-white/90 drop-shadow-sm'
          )}>
            <Clock className="w-3 h-3 shrink-0" />
            {session.startTime}-{session.endTime}
          </div>
        )}

        {spanSlots >= 2 && (
          <div className={cn(
            'flex items-center gap-1 text-[11px]',
            isLocked ? 'text-white/80' : 'text-white/80 drop-shadow-sm'
          )}>
            <User className="w-3 h-3 shrink-0" />
            <span className="truncate">{session.teacherName}</span>
          </div>
        )}

        {spanSlots >= 3 && session.classroomName && (
          <div className={cn(
            'flex items-center gap-1 text-[11px]',
            isLocked ? 'text-[#e8ca74] font-semibold drop-shadow-sm' : 'text-yellow-100 font-semibold drop-shadow-sm'
          )}>
            <MapPin className="w-3 h-3 shrink-0" />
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
    <div className="rounded-2xl border border-mtu-navy-300/40 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-white/80 to-blue-50/50 dark:from-mtu-navy-900/80 dark:to-[#0f172a]/90">
      {/* Scrollable container */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {/* Header Row */}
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

          {/* Time Slots Grid */}
          <div className="grid grid-cols-[64px_repeat(6,1fr)]">
            {/* Time labels column */}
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

            {/* Day columns */}
            {DND_DAYS.map((day) => {
  
              const daySessions = sessionsByDay.get(day.value) || [];

              return (
                <div key={day.value} className="relative border-l border-mtu-navy-200/40 dark:border-white/10">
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
