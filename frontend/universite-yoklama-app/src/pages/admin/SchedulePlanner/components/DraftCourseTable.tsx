'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  Clock,
  MapPin,
  User,
  BookOpen,
  Lock,
  Unlock,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Tooltip } from '@/components/atoms/Tooltip';
import { EmptyState } from '@/components/molecules/EmptyState';
import { cn } from '@/utils/cn';
import type { DraftCourse, LocalConflict } from '../types';
import { DAYS_OF_WEEK } from '../types';

interface DraftCourseTableProps {
  courses: DraftCourse[];
  onEdit?: (course: DraftCourse) => void;
  onDelete?: (tempId: string) => void;
  onToggleLock?: (tempId: string) => void;
  conflicts?: LocalConflict[];
  conflictSessionIds?: Set<string>;
}

export default function DraftCourseTable({
  courses,
  onEdit,
  onDelete,
  onToggleLock,
  conflicts = [],
  conflictSessionIds = new Set(),
}: DraftCourseTableProps) {
  const { t } = useTranslation();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (tempId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tempId)) {
        next.delete(tempId);
      } else {
        next.add(tempId);
      }
      return next;
    });
  };

  const getDayLabel = (day: number) =>
    DAYS_OF_WEEK.find((d) => d.value === day)?.label || `Gün ${day}`;

  // Check if a course has any conflicting sessions
  const courseHasConflict = (course: DraftCourse) =>
    course.sessionTemplates.some((st) => conflictSessionIds.has(st.tempId));

  // Get conflict messages for a specific session template
  const getSessionConflictMessages = (sessionTempId: string): string[] => {
    return conflicts
      .filter((c) => c.session1Id === sessionTempId || c.session2Id === sessionTempId)
      .map((c) => c.message);
  };

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Henüz taslak ders eklenmemiş"
        description="Dönemden içe aktararak veya yeni ders ekleyerek başlayın."
        size="md"
      />
    );
  }

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_1fr_1fr_auto_auto] gap-4 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-t-xl bg-gradient-to-r from-mtu-navy-100/60 to-mtu-turquoise-50/40 dark:from-mtu-navy-800/60 dark:to-mtu-turquoise-900/20 border-b border-mtu-navy-200/30 dark:border-white/10">
        <span className="text-mtu-navy-700 dark:text-mtu-turquoise-300">Ders Kodu</span>
        <span className="text-mtu-navy-600 dark:text-mtu-gray-300">Ders Adı</span>
        <span className="text-mtu-navy-600 dark:text-mtu-gray-300">{t('courses.teacher')}</span>
        <span className="text-mtu-navy-600 dark:text-mtu-gray-300">Oturumlar</span>
        <span className="text-mtu-navy-600 dark:text-mtu-gray-300">{t('common.actions')}</span>
      </div>

      {/* Rows */}
      {courses.map((course) => {
        const isExpanded = expandedIds.has(course.tempId);
        const isLocked = course.isLocked;
        const isExisting = course.isExisting;

        return (
          <motion.div
            key={course.tempId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={cn(
              'rounded-xl border overflow-hidden transition-all duration-200 backdrop-blur-sm border-l-4',
              isLocked
                ? 'border-l-mtu-gold-400 dark:border-l-mtu-gold-500/60 border-mtu-gold-200/30 dark:border-mtu-gold-500/10 bg-mtu-gold-50/20 dark:bg-mtu-gold-900/10'
                : isExisting
                  ? 'border-l-mtu-orange-400 dark:border-l-mtu-orange-500/60 border-mtu-orange-200/30 dark:border-mtu-orange-500/10 bg-mtu-orange-50/20 dark:bg-mtu-orange-900/10 hover:border-mtu-orange-300/50 dark:hover:border-mtu-orange-500/25'
                  : 'border-l-mtu-turquoise-400 dark:border-l-mtu-turquoise-500/60 border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 bg-mtu-turquoise-50/15 dark:bg-mtu-turquoise-900/10 hover:border-mtu-turquoise-300/50 dark:hover:border-mtu-turquoise-500/25'
            )}
          >
            {/* Main Row */}
            <div
              className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_1fr_auto_auto] gap-2 lg:gap-4 p-4 items-center cursor-pointer"
              onClick={() => toggleExpand(course.tempId)}
            >
              <div className="flex items-center gap-2">
                <button className="p-0.5 text-mtu-gray-400">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
                <span className={cn(
                  'font-mono font-semibold text-sm',
                  isLocked ? 'text-mtu-gray-500 dark:text-mtu-gray-400' : 'text-mtu-navy-900 dark:text-white'
                )}>
                  {course.courseCode}
                </span>
                {isExisting && isLocked && (
                  <Badge variant="gold" size="xs">Mevcut</Badge>
                )}
                {isExisting && !isLocked && (
                  <Badge variant="orange" size="xs">Düzenleniyor</Badge>
                )}
                {!isExisting && (
                  <Badge variant="primary" size="xs">Taslak</Badge>
                )}
              </div>
              <span className={cn(
                'text-sm truncate',
                isLocked ? 'text-mtu-gray-400' : 'text-mtu-navy-700 dark:text-mtu-gray-200'
              )}>
                {course.courseName}
              </span>
              <div className={cn(
                'flex items-center gap-1.5 text-sm',
                isLocked ? 'text-mtu-gray-400' : 'text-mtu-gray-500 dark:text-mtu-gray-400'
              )}>
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{course.teacherName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" size="sm">
                  {course.sessionTemplates.length} oturum
                </Badge>
                {courseHasConflict(course) && (
                  <Badge variant="warning" size="xs" className="animate-pulse">
                    <AlertTriangle className="w-3 h-3" />
                    Çakışma
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                {/* Lock/Unlock for existing courses */}
                {isExisting && onToggleLock && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onToggleLock(course.tempId)}
                    title={isLocked ? 'Kilidi Aç' : 'Kilitle'}
                    className={cn(
                      'rounded-lg',
                      isLocked
                        ? 'hover:text-mtu-turquoise-500 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
                        : 'hover:text-mtu-orange-500 hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10'
                    )}
                  >
                    {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  </Button>
                )}
                {!isLocked && onEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(course)}
                    title="Düzenle"
                    className="rounded-lg hover:text-mtu-turquoise-500 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                )}
                {!isLocked && onDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(course.tempId)}
                    title="Sil"
                    className="rounded-lg hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Expanded Detail */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-0 border-t border-mtu-navy-100/30 dark:border-white/5">
                    <div className="grid gap-2 mt-3">
                      {course.sessionTemplates.map((st) => {
                        const hasConflict = conflictSessionIds.has(st.tempId);
                        const conflictMsgs = hasConflict ? getSessionConflictMessages(st.tempId) : [];

                        return (
                          <div
                            key={st.tempId}
                            className={cn(
                              'flex flex-wrap items-center gap-2 sm:gap-3 p-2.5 rounded-lg text-sm border-l-4',
                              st.sessionType === 'Theoretical'
                                ? 'border-l-mtu-turquoise-400 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10'
                                : 'border-l-mtu-orange-400 bg-mtu-orange-50/40 dark:bg-mtu-orange-500/10',
                              hasConflict &&
                                'ring-2 ring-red-400/50 dark:ring-red-500/40 border-l-red-400 dark:border-l-red-500 bg-red-50/30 dark:bg-red-500/10'
                            )}
                          >
                            {hasConflict && (
                              <Tooltip
                                variant="error"
                                content={conflictMsgs.join(' | ') || 'Çakışma tespit edildi'}
                                position="right"
                              >
                                <AlertTriangle className="w-4 h-4 text-red-500 cursor-help shrink-0 animate-pulse" />
                              </Tooltip>
                            )}
                            <Badge
                              variant={st.sessionType === 'Theoretical' ? 'primary' : 'warning'}
                              size="xs"
                            >
                              {st.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                            </Badge>
                            <span className="font-medium text-mtu-navy-700 dark:text-mtu-gray-200">
                              {getDayLabel(st.dayOfWeek)}
                            </span>
                            <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{st.startTime} - {st.endTime}</span>
                            </div>
                            <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400">
                              <MapPin className="w-3.5 h-3.5" />
                              <span className="truncate">
                                {st.buildingName ? `${st.buildingName} - ` : ''}{st.classroomName}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {course.sessionTemplates.length === 0 && (
                        <p className="text-sm text-mtu-gray-400 text-center py-2">
                          Oturum şablonu eklenmemiş
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
