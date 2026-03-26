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
  Edit2,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cn } from '@/utils/cn';
import type { DnDDraftCourse, UnscheduledSession, ScheduledSession } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// DRAGGABLE SESSION CARD
// ═══════════════════════════════════════════════════════════════════════════════

function DraggableSessionCard({
  session,
  isLocked,
  isEditMode,
  onRemove,
}: {
  session: UnscheduledSession;
  isLocked: boolean;
  isEditMode: boolean;
  onRemove?: () => void;
}) {
  const disabled = isLocked || !isEditMode;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `unscheduled-${session.tempId}`,
    data: {
      type: 'unscheduled-session',
      session,
    },
    disabled,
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
      {...(disabled ? {} : listeners)}
      {...(disabled ? {} : attributes)}
      className={cn(
        'flex items-center gap-2 p-2.5 rounded-lg',
        'border transition-all duration-150',
        'select-none touch-none',
        disabled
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
      {!disabled && <GripVertical className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />}
      <Badge
        variant={isTheoretical ? 'primary' : 'warning'}
        size="xs"
      >
        {isTheoretical ? 'T' : 'U'}
      </Badge>
      <span className="text-xs font-medium text-mtu-navy-800 dark:text-mtu-gray-200 truncate flex-1">
        {isTheoretical ? 'Teorik' : 'Uygulama'} {session.sessionIndex}
      </span>
      {isEditMode && !isLocked && onRemove && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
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
  isEditMode: boolean;
  onAddCourse: () => void;
  onRemoveCourse: (tempId: string) => void;
  onRemoveSession: (courseTempId: string, sessionTempId: string) => void;
  onAddSession?: (courseTempId: string, sessionType: 'Theoretical' | 'Practical') => void;
  onToggleLock: (tempId: string) => void;
  onEditCourse?: (course: DnDDraftCourse) => void;
  totalScheduled: number;
  totalUnscheduled: number;
}

export default function SessionPalette({
  courseGroups,
  isEditMode,
  onAddCourse,
  onRemoveCourse,
  onRemoveSession,
  onAddSession,
  onToggleLock,
  onEditCourse,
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
    <div className="w-full lg:w-72 shrink-0 flex flex-col h-auto lg:h-full max-h-[50vh] lg:max-h-full">
      {/* Header */}
      <div className="p-4 border-b border-mtu-navy-200/30 dark:border-white/10 bg-gradient-to-b from-mtu-navy-100/50 to-mtu-navy-50/20 dark:from-mtu-navy-800/60 dark:to-mtu-navy-800/30">
        <h3 className="text-sm font-bold text-mtu-navy-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-mtu-turquoise-500" />
          Oturumlar
        </h3>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant="orange" size="xs">
            {totalUnscheduled} bekliyor
          </Badge>
          <Badge variant="primary" size="xs">
            {totalScheduled} yerleşti
          </Badge>
        </div>
        {(existingCount > 0 || draftCount > 0) && (
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {existingCount > 0 && (
              <Badge variant="gold" size="xs">
                {existingCount} mevcut ({lockedCount} kilitli)
              </Badge>
            )}
            {draftCount > 0 && (
              <Badge variant="primary" size="xs">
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
                  'rounded-xl border overflow-hidden border-l-[3px]',
                  'backdrop-blur-sm',
                  isLocked
                    ? 'border-l-mtu-gold-400 bg-mtu-gold-50/20 dark:bg-mtu-gold-900/10 border-mtu-gold-200/30 dark:border-mtu-gold-500/15'
                    : isExisting
                      ? 'border-l-mtu-orange-400 bg-mtu-orange-50/25 dark:bg-mtu-orange-500/8 border-mtu-orange-200/40 dark:border-mtu-orange-500/15'
                      : 'border-l-mtu-turquoise-400 bg-mtu-turquoise-50/20 dark:bg-mtu-turquoise-500/8 border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15',
                  allPlaced && !isLocked && 'border-l-emerald-400 bg-emerald-50/20 dark:bg-emerald-500/8 border-emerald-200/40 dark:border-emerald-500/20'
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
                  {/* Expand chevron */}
                  <button className="p-0.5 text-mtu-gray-400 shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Course info */}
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
                        <Badge variant="gold" size="xs" className="!text-[9px] !px-1 !py-0">
                          Mevcut
                        </Badge>
                      )}
                      {isExisting && !isLocked && (
                        <Badge variant="orange" size="xs" className="!text-[9px] !px-1 !py-0">
                          Düzenleniyor
                        </Badge>
                      )}
                      {!isExisting && (
                        <Badge variant="primary" size="xs" className="!text-[9px] !px-1 !py-0">
                          Taslak
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                      {course.courseName}
                    </p>
                  </div>

                  {/* Action buttons — left side: delete, edit */}
                  {isEditMode && !isLocked && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveCourse(course.tempId);
                        }}
                        className="p-1 rounded-md hover:bg-red-50/50 dark:hover:bg-red-500/10 text-mtu-gray-400 hover:text-red-500 transition-colors"
                        title="Dersi Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {onEditCourse && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditCourse(course);
                          }}
                          className="p-1 rounded-md hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10 text-mtu-gray-400 hover:text-mtu-turquoise-500 transition-colors"
                          title="Dersi Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Progress indicator */}
                  {allPlaced && !isLocked ? (
                    <CheckCircle2 className="w-4 h-4 text-mtu-turquoise-500 shrink-0" />
                  ) : !isLocked ? (
                    <Badge variant="secondary" size="xs">
                      {unscheduled.length}/{unscheduled.length + scheduled.length}
                    </Badge>
                  ) : null}

                  {/* Lock/Unlock Button — always right-most for existing courses */}
                  {isExisting && isEditMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLock(course.tempId);
                      }}
                      className={cn(
                        'p-1 rounded-md transition-colors shrink-0',
                        isLocked
                          ? 'hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10 text-mtu-gray-400 hover:text-mtu-turquoise-500'
                          : 'hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10 text-mtu-orange-500 hover:text-mtu-orange-600'
                      )}
                      title={isLocked ? 'Kilidi Aç — Düzenlemeye İzin Ver' : 'Kilitle — Düzenlemeyi Durdur'}
                    >
                      {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  )}

                  {/* Lock icon when not in edit mode */}
                  {isExisting && !isEditMode && isLocked && (
                    <Lock className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />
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
                          {course.teacherName || 'Bilinmiyor'}
                        </div>

                        {/* Oturum Ekle Butonları (edit mode + kilitsiz dersler için) */}
                        {isEditMode && !isLocked && onAddSession && (
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <button
                              onClick={() => onAddSession(course.tempId, 'Theoretical')}
                              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-100 dark:hover:bg-mtu-turquoise-500/20 transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                              Teorik
                            </button>
                            <button
                              onClick={() => onAddSession(course.tempId, 'Practical')}
                              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 hover:bg-mtu-orange-100 dark:hover:bg-mtu-orange-500/20 transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                              Uygulama
                            </button>
                          </div>
                        )}

                        {/* Unscheduled Sessions — Draggable */}
                        {unscheduled.map((session) => (
                          <DraggableSessionCard
                            key={session.tempId}
                            session={session}
                            isLocked={isLocked}
                            isEditMode={isEditMode}
                            onRemove={() => onRemoveSession(course.tempId, session.tempId)}
                          />
                        ))}

                        {/* Scheduled Sessions — Gösterim */}
                        {scheduled.map((session) => {
                          const isOutOfRange = (() => {
                            const [h] = session.startTime.split(':').map(Number);
                            return (h || 0) < 8 || (h || 0) >= 20;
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
                                <Tooltip variant="warning" content="Saat aralığı dışında (08:00-20:00)" position="top">
                                  <AlertTriangle className="w-3 h-3 text-mtu-orange-500 shrink-0 cursor-help" />
                                </Tooltip>
                              )}
                              {isEditMode && !isLocked && (
                                <button
                                  onPointerDown={(e) => e.stopPropagation()}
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

      {/* Footer — Add Course Button (only in edit mode) */}
      {isEditMode && (
        <div className="p-3 border-t border-mtu-navy-200/30 dark:border-white/10 bg-gradient-to-t from-mtu-navy-50/30 to-transparent dark:from-mtu-navy-800/20">
          <Button
            variant="outline-turquoise"
            size="sm"
            className="w-full"
            onClick={onAddCourse}
          >
            Yeni Ders Ekle
          </Button>
        </div>
      )}
    </div>
  );
}
