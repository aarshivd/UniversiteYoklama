'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  ChevronDown,
  ChevronRight,
  Trash2,
  GripVertical,
  BookOpen,
  CheckCircle2,
  User,
  Lock,
  Unlock,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { DnDDraftCourse, UnscheduledSession, ScheduledSession } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// DRAGGABLE SESSION CARD
// ═══════════════════════════════════════════════════════════════════════════════

function DraggableSessionCard({
  session,
  isLocked,
  onRemove,
}: {
  session: UnscheduledSession;
  isLocked: boolean;
  onRemove?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `unscheduled-${session.tempId}`,
    data: {
      type: 'unscheduled-session',
      session,
    },
    disabled: isLocked,
  });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  const isTheoretical = session.sessionType === 'Theoretical';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(isLocked ? {} : listeners)}
      {...(isLocked ? {} : attributes)}
      className={cn(
        'flex items-center gap-2 p-2.5 rounded-lg',
        'border transition-all duration-150',
        'select-none touch-none',
        isLocked
          ? 'cursor-default opacity-60 bg-mtu-gray-50/40 dark:bg-mtu-gray-800/20 border-mtu-gray-200/30 dark:border-white/5'
          : cn(
              'cursor-grab active:cursor-grabbing',
              isTheoretical
                ? 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 hover:border-mtu-turquoise-300 dark:hover:border-mtu-turquoise-500/40'
                : 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20 hover:border-mtu-orange-300 dark:hover:border-mtu-orange-500/40'
            ),
        isDragging && 'opacity-40 scale-95'
      )}
    >
      {!isLocked && <GripVertical className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />}
      <Badge
        variant={isTheoretical ? 'primary' : 'warning'}
        size="xs"
      >
        {isTheoretical ? 'T' : 'U'}
      </Badge>
      <span className="text-xs font-medium text-mtu-navy-800 dark:text-mtu-gray-200 truncate flex-1">
        {isTheoretical ? 'Teorik' : 'Uygulama'} {session.sessionIndex}
      </span>
      {!isLocked && onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="p-0.5 rounded hover:bg-red-50/50 dark:hover:bg-red-500/10 text-mtu-gray-400 hover:text-red-500 transition-colors shrink-0"
          title="Oturumu Sil"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION PALETTE
// ═══════════════════════════════════════════════════════════════════════════════

interface CourseGroup {
  course: DnDDraftCourse;
  unscheduled: UnscheduledSession[];
  scheduled: ScheduledSession[];
}

interface SessionPaletteProps {
  courseGroups: CourseGroup[];
  onAddCourse: () => void;
  onRemoveCourse: (tempId: string) => void;
  onRemoveSession: (courseTempId: string, sessionTempId: string) => void;
  onToggleLock: (tempId: string) => void;
  totalScheduled: number;
  totalUnscheduled: number;
}

export default function SessionPalette({
  courseGroups,
  onAddCourse,
  onRemoveCourse,
  onRemoveSession,
  onToggleLock,
  totalScheduled,
  totalUnscheduled,
}: SessionPaletteProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(courseGroups.map((g) => g.course.tempId))
  );

  const toggleExpand = (tempId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tempId)) next.delete(tempId);
      else next.add(tempId);
      return next;
    });
  };

  // Sayılar
  const existingCount = courseGroups.filter((g) => g.course.isExisting).length;
  const draftCount = courseGroups.filter((g) => !g.course.isExisting).length;
  const lockedCount = courseGroups.filter((g) => g.course.isLocked).length;

  return (
    <div className="w-72 shrink-0 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-mtu-navy-200/30 dark:border-white/10">
        <h3 className="text-sm font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-mtu-turquoise-500" />
          Oturumlar
        </h3>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant="secondary" size="xs">
            {totalUnscheduled} bekliyor
          </Badge>
          <Badge variant="success" size="xs">
            {totalScheduled} yerleşti
          </Badge>
        </div>
        {(existingCount > 0 || draftCount > 0) && (
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {existingCount > 0 && (
              <Badge variant="warning" size="xs">
                {existingCount} mevcut ({lockedCount} kilitli)
              </Badge>
            )}
            {draftCount > 0 && (
              <Badge variant="info" size="xs">
                {draftCount} taslak
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Course List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <AnimatePresence>
          {courseGroups.map(({ course, unscheduled, scheduled }) => {
            const isExpanded = expandedIds.has(course.tempId);
            const allPlaced = unscheduled.length === 0 && scheduled.length > 0;
            const isLocked = course.isLocked;
            const isExisting = course.isExisting;

            return (
              <motion.div
                key={course.tempId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={cn(
                  'rounded-xl border overflow-hidden',
                  'backdrop-blur-sm',
                  isLocked
                    ? 'bg-mtu-gray-50/40 dark:bg-mtu-gray-800/10 border-mtu-gray-200/40 dark:border-white/5'
                    : isExisting
                      ? 'bg-mtu-orange-50/20 dark:bg-mtu-orange-500/5 border-mtu-orange-200/40 dark:border-mtu-orange-500/15'
                      : 'bg-white/60 dark:bg-white/5 border-mtu-navy-200/30 dark:border-white/10',
                  allPlaced && !isLocked && 'border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30'
                )}
              >
                {/* Course Header */}
                <div
                  className={cn(
                    'flex items-center gap-2 p-3 cursor-pointer transition-colors',
                    isLocked
                      ? 'hover:bg-mtu-gray-100/30 dark:hover:bg-white/3'
                      : 'hover:bg-mtu-navy-50/30 dark:hover:bg-white/5'
                  )}
                  onClick={() => toggleExpand(course.tempId)}
                >
                  <button className="p-0.5 text-mtu-gray-400">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={cn(
                        'text-xs font-bold truncate',
                        isLocked
                          ? 'text-mtu-gray-500 dark:text-mtu-gray-400'
                          : 'text-mtu-navy-900 dark:text-white'
                      )}>
                        {course.courseCode}
                      </p>
                      {isExisting && isLocked && (
                        <Badge variant="secondary" size="xs" className="!text-[9px] !px-1 !py-0">
                          Mevcut
                        </Badge>
                      )}
                      {isExisting && !isLocked && (
                        <Badge variant="warning" size="xs" className="!text-[9px] !px-1 !py-0">
                          Düzenleniyor
                        </Badge>
                      )}
                      {!isExisting && (
                        <Badge variant="info" size="xs" className="!text-[9px] !px-1 !py-0">
                          Taslak
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                      {course.courseName}
                    </p>
                  </div>
                  {allPlaced && !isLocked ? (
                    <CheckCircle2 className="w-4 h-4 text-mtu-turquoise-500 shrink-0" />
                  ) : !isLocked ? (
                    <Badge variant="secondary" size="xs">
                      {unscheduled.length}/{unscheduled.length + scheduled.length}
                    </Badge>
                  ) : null}

                  {/* Lock/Unlock Button (existing courses only) */}
                  {isExisting && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLock(course.tempId);
                      }}
                      className={cn(
                        'p-1 rounded-md transition-colors',
                        isLocked
                          ? 'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10 text-mtu-gray-400 hover:text-mtu-turquoise-500'
                          : 'hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10 text-mtu-orange-500 hover:text-mtu-orange-600'
                      )}
                      title={isLocked ? 'Kilidi Aç — Düzenlemeye İzin Ver' : 'Kilitle — Düzenlemeyi Durdur'}
                    >
                      {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  )}

                  {/* Delete Button (only for unlocked courses) */}
                  {!isLocked && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCourse(course.tempId);
                      }}
                      className="p-1 rounded-md hover:bg-red-50/50 dark:hover:bg-red-500/10 text-mtu-gray-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Expanded Sessions */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 pb-3 space-y-1.5">
                        {/* Öğretmen bilgisi */}
                        <div className="flex items-center gap-1.5 text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
                          <User className="w-3 h-3" />
                          {course.teacherName}
                        </div>

                        {/* Unscheduled Sessions — Draggable (only if not locked) */}
                        {unscheduled.map((session) => (
                          <DraggableSessionCard
                            key={session.tempId}
                            session={session}
                            isLocked={isLocked}
                            onRemove={() => onRemoveSession(course.tempId, session.tempId)}
                          />
                        ))}

                        {/* Scheduled Sessions — Gösterim */}
                        {scheduled.map((session) => {
                          const isOutOfRange = (() => {
                            const [h] = session.startTime.split(':').map(Number);
                            return h < 8 || h >= 20;
                          })();

                          return (
                            <div
                              key={session.tempId}
                              className={cn(
                                'flex items-center gap-2 p-2.5 rounded-lg border',
                                isLocked
                                  ? 'bg-mtu-gray-50/30 dark:bg-mtu-gray-800/10 border-mtu-gray-200/20 dark:border-white/3'
                                  : 'bg-mtu-gray-50/50 dark:bg-mtu-navy-800/30 border-mtu-gray-200/30 dark:border-white/5'
                              )}
                            >
                              <CheckCircle2 className={cn(
                                'w-3.5 h-3.5 shrink-0',
                                isLocked ? 'text-mtu-gray-400' : 'text-mtu-turquoise-500'
                              )} />
                              <Badge
                                variant={session.sessionType === 'Theoretical' ? 'primary' : 'warning'}
                                size="xs"
                              >
                                {session.sessionType === 'Theoretical' ? 'T' : 'U'}
                              </Badge>
                              <span className={cn(
                                'text-xs truncate',
                                isLocked ? 'text-mtu-gray-400' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                              )}>
                                {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uyg.'}{' '}
                                {session.sessionIndex} — {session.startTime}-{session.endTime}
                              </span>
                              {isOutOfRange && (
                                <AlertTriangle className="w-3 h-3 text-mtu-orange-500 shrink-0" title="Saat aralığı dışında (08:00-20:00)" />
                              )}
                              {!isLocked && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRemoveSession(course.tempId, session.tempId);
                                  }}
                                  className="p-0.5 rounded hover:bg-red-50/50 dark:hover:bg-red-500/10 text-mtu-gray-400 hover:text-red-500 transition-colors shrink-0"
                                  title="Oturumu Sil"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {unscheduled.length === 0 && scheduled.length === 0 && (
                          <p className="text-[11px] text-mtu-gray-400 text-center py-2">
                            Oturum yok
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {courseGroups.length === 0 && (
          <div className="text-center py-8">
            <BookOpen className="w-8 h-8 text-mtu-gray-300 dark:text-mtu-gray-600 mx-auto mb-2" />
            <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500">
              Henüz ders eklenmedi
            </p>
          </div>
        )}
      </div>

      {/* Footer — Add Course Button */}
      <div className="p-3 border-t border-mtu-navy-200/30 dark:border-white/10">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onAddCourse}
        >
          <Plus className="w-4 h-4" />
          Yeni Ders Ekle
        </Button>
      </div>
    </div>
  );
}
