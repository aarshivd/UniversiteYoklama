'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  BookOpen,
  User,
  Users,
  Calendar,
  Clock,
  Building2,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { calculateSemesterWeeks } from '@/utils/semester';
import type { Course } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPES } from '../types';

interface CourseDetailDrawerProps {
  course: Course;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onManageStudents: () => void;
}

export default function CourseDetailDrawer({
  course,
  onClose,
  onEdit,
  onDelete,
  onManageStudents,
}: CourseDetailDrawerProps) {
  const { t } = useTranslation();
  const { currentSemester } = useCurrentSemester();
  const weeksPerSemester = calculateSemesterWeeks(currentSemester) || 14;

  const { data: students = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['course-students', course.id],
    queryFn: () => coursesApi.getStudents(course.id),
  });

  const getDayLabel = (dayValue: number) => {
    return DAYS_OF_WEEK.find((d) => d.value === dayValue)?.label || '';
  };

  const getSessionTypeLabel = (type: string) => {
    return SESSION_TYPES.find((t) => t.value === type)?.label || type;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex justify-end"
      >
        {}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        {}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-lg bg-white/95 dark:bg-mtu-navy-600/95 backdrop-blur-xl border-l border-mtu-navy-100/50 dark:border-white/10 overflow-y-auto"
        >
          {}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-mtu-navy-600/95 backdrop-blur-xl border-b border-mtu-navy-100/50 dark:border-white/10 p-6">
            <div className="flex items-start justify-between">
              <div>
                <Badge
                  variant={course.isActive ? 'success' : 'error'}
                  size="sm"
                  className="mb-2"
                >
                  {course.isActive ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {t('common.active')}
                    </>
                  ) : t('common.inactive')}
                </Badge>
                <h2 className="text-xl font-bold text-mtu-navy-800 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-mtu-turquoise-400" />
                  {course.courseName}
                </h2>
                <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">{course.courseCode}</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {}
          <div className="p-6 space-y-6">
            {}
            <div className="grid grid-cols-2 gap-4">
              <GlassCard variant="light" padding="md" className="text-center">
                <Users className="w-6 h-6 text-mtu-turquoise-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-mtu-navy-800 dark:text-white">
                  {loadingStudents ? <Spinner size="sm" /> : students.length}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.students')}</p>
              </GlassCard>
              <GlassCard variant="light" padding="md" className="text-center">
                <Calendar className="w-6 h-6 text-mtu-primary-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-mtu-navy-800 dark:text-white">
                  {course.sessionTemplates?.length || 0}
                </p>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.sessionsCount')}</p>
              </GlassCard>
            </div>

            {}
            <GlassCard variant="light" padding="md">
              <div className="flex items-center gap-3 mb-4">
                <User className="w-5 h-5 text-mtu-turquoise-400" />
                <h3 className="text-mtu-navy-800 dark:text-white font-medium">{t('courses.teacher')}</h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 font-medium">
                  {course.teacherName?.charAt(0) || 'T'}
                </div>
                <div>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">{course.teacherName || t('admin.notAssigned')}</p>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.courseInstructor')}</p>
                </div>
              </div>
            </GlassCard>

            {}
            <GlassCard variant="light" padding="md">
              <div className="flex items-center gap-3 mb-4">
                <Calendar className="w-5 h-5 text-mtu-turquoise-400" />
                <h3 className="text-mtu-navy-800 dark:text-white font-medium">{t('admin.courseSchedule')}</h3>
              </div>
              {course.sessionTemplates && course.sessionTemplates.length > 0 ? (
                <div className="space-y-3">
                  {course.sessionTemplates.map((template, index) => (
                    <div
                      key={index}
                      className="p-3 glass-inner"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Badge
                          variant={
                            template.sessionType === 'Theoretical' ? 'primary' : 'warning'
                          }
                          size="xs"
                        >
                          {getSessionTypeLabel(template.sessionType)}
                        </Badge>
                        <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          {getDayLabel(template.dayOfWeek)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-mtu-gray-600 dark:text-mtu-gray-300">
                          <Clock className="w-4 h-4" />
                          {template.startTime} - {template.endTime}
                        </div>
                        <div className="flex items-center gap-1 text-mtu-gray-600 dark:text-mtu-gray-300">
                          <Building2 className="w-4 h-4" />
                          {template.classroomName || `Derslik #${template.classroomId}`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{t('admin.noSessionsAdded')}</p>
              )}
            </GlassCard>

            {}
            <GlassCard variant="light" padding="md">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-mtu-gold-400" />
                <h3 className="text-mtu-navy-800 dark:text-white font-medium">{t('admin.absenceLimits')}</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 glass-inner text-center">
                  <p className="text-2xl font-bold text-mtu-navy-800 dark:text-white">
                    {course.theoreticalAbsenceLimit != null
                      ? course.theoreticalAbsenceLimit
                      : course.theoreticalAbsenceLimitPercentage != null
                        ? (
                          <>
                            <span>%{course.theoreticalAbsenceLimitPercentage}</span>
                            <span className="block text-sm font-normal text-mtu-gray-500 dark:text-mtu-gray-400">
                              ≈ {Math.ceil(course.theoreticalSessionCount * weeksPerSemester * course.theoreticalAbsenceLimitPercentage / 100)} oturum
                            </span>
                          </>
                        )
                        : '-'}
                  </p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.theoretical')}</p>
                </div>
                <div className="p-3 glass-inner text-center">
                  <p className="text-2xl font-bold text-mtu-navy-800 dark:text-white">
                    {course.practicalAbsenceLimit != null
                      ? course.practicalAbsenceLimit
                      : course.practicalAbsenceLimitPercentage != null
                        ? (
                          <>
                            <span>%{course.practicalAbsenceLimitPercentage}</span>
                            <span className="block text-sm font-normal text-mtu-gray-500 dark:text-mtu-gray-400">
                              ≈ {Math.ceil(course.practicalSessionCount * weeksPerSemester * course.practicalAbsenceLimitPercentage / 100)} oturum
                            </span>
                          </>
                        )
                        : '-'}
                  </p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.practical')}</p>
                </div>
              </div>
            </GlassCard>

            {}
            <div className="space-y-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
              <Button
                variant="secondary"
                className="w-full"
                onClick={onManageStudents}
              >

                {t('admin.manageStudents')}
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={onEdit}>
                  {t('admin.editCourse')}
                </Button>
                <Button
                  variant="danger"
                  onClick={onDelete}
                >
                  {t('admin.deleteCourse')}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

