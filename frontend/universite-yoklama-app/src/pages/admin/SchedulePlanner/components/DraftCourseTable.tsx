'use client';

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
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { EmptyState } from '@/components/molecules/EmptyState';
import { cn } from '@/utils/cn';
import type { DraftCourse } from '../types';
import { DAYS_OF_WEEK } from '../types';

interface DraftCourseTableProps {
  courses: DraftCourse[];
  onEdit: (course: DraftCourse) => void;
  onDelete: (tempId: string) => void;
  onToggleLock?: (tempId: string) => void;
}

export default function DraftCourseTable({
  courses,
  onEdit,
  onDelete,
  onToggleLock,
}: DraftCourseTableProps) {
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
      <div className="hidden sm:grid sm:grid-cols-[1fr_1fr_1fr_auto_auto] gap-4 px-4 py-2 text-xs font-semibold text-mtu-gray-500 dark:text-mtu-gray-400 uppercase tracking-wider">
        <span>Ders Kodu</span>
        <span>Ders Adı</span>
        <span>Öğretmen</span>
        <span>Oturumlar</span>
        <span>İşlemler</span>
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
              'rounded-xl border overflow-hidden transition-all duration-200',
              isLocked
                ? 'border-mtu-gray-200/30 dark:border-white/5 bg-mtu-gray-50/30 dark:bg-mtu-gray-800/10'
                : 'border-mtu-navy-200/30 dark:border-white/10 bg-white/50 dark:bg-white/5 hover:border-mtu-turquoise-300/40 dark:hover:border-mtu-turquoise-500/20'
            )}
          >
            {/* Main Row */}
            <div
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto_auto] gap-2 sm:gap-4 p-4 items-center cursor-pointer"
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
                  <Badge variant="secondary" size="xs">Mevcut</Badge>
                )}
                {isExisting && !isLocked && (
                  <Badge variant="warning" size="xs">Düzenleniyor</Badge>
                )}
                {!isExisting && (
                  <Badge variant="info" size="xs">Taslak</Badge>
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
              <Badge variant="secondary" size="sm">
                {course.sessionTemplates.length} oturum
              </Badge>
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
                {!isLocked && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(course)}
                      title="Düzenle"
                      className="rounded-lg hover:text-mtu-turquoise-500 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(course.tempId)}
                      title="Sil"
                      className="rounded-lg hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </>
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
                      {course.sessionTemplates.map((st) => (
                        <div
                          key={st.tempId}
                          className="flex items-center gap-3 p-2.5 rounded-lg bg-mtu-gray-50/50 dark:bg-mtu-navy-800/30 text-sm"
                        >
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
                      ))}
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
