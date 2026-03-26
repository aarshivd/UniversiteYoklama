'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, AlertTriangle, Info, List, CalendarDays, Clock, MapPin, GraduationCap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';

import CourseAccordionItem from './components/CourseAccordionItem';
import StudentWeeklyCalendar from './components/StudentWeeklyCalendar';
import CalendarSessionModal from './components/CalendarSessionModal';
import { useStudentCourses } from './hooks/useStudentCourses';
import type { ViewMode, StudentCalendarSession } from './types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function MyCourses() {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const { courses, calendarSessions, exams, examCalendarSessions, examWeekInfo, isLoading, error, refetch } = useStudentCourses(user?.id);
  const { currentSemester } = useCurrentSemester();
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedCalendarSession, setSelectedCalendarSession] = useState<StudentCalendarSession | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const toggleCourse = (courseId: number) => {
    setExpandedCourseId(prev => prev === courseId ? null : courseId);
  };

  // When clicking a session in the calendar, show detail modal
  const handleCalendarSessionClick = (session: StudentCalendarSession) => {
    setSelectedCalendarSession(session);
  };

  // Loading state
  if (isLoading && courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('dashboard.errorOccurred')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            {t('auth.retry')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full">
      {/* Soft page-level background gradient */}
      <div className="pointer-events-none fixed inset-0 -z-10 dark:hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-mtu-navy-50/70 via-white to-mtu-turquoise-50/50" />
        <div className="absolute top-0 right-0 w-[500px] h-[350px] rounded-full bg-mtu-turquoise-100/25 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[300px] rounded-full bg-mtu-navy-100/20 blur-3xl" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Header Banner */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="gradient" padding="lg" shadow="lg">
            <div className="relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-mtu-turquoise-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-mtu-gold-400/15 rounded-full blur-3xl" />

              <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                    <BookOpen className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-white">
                      {t('courses.mySchedule')}
                    </h1>
                    <p className="text-mtu-gray-300 dark:text-mtu-gray-400 mt-0.5">
                      {t('courses.registeredCount', { count: String(courses.length) })}
                    </p>
                  </div>
                </div>

                {/* View Toggle */}
                <div className="flex items-center rounded-lg p-1 bg-white/15 backdrop-blur-sm border border-white/15">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                      viewMode === 'list'
                        ? 'bg-white/25 text-white shadow-sm'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    )}
                    title={t('courses.listView')}
                  >
                    <List className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('courses.listView')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('schedule')}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                      viewMode === 'schedule'
                        ? 'bg-white/25 text-white shadow-sm'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    )}
                    title={t('courses.scheduleView')}
                  >
                    <CalendarDays className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('courses.schedule')}</span>
                  </button>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Content - key forces remount on view change for clean animation */}
        <motion.div
          key={viewMode}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {viewMode === 'list' ? (
            // Accordion List View
            <>
              {/* Exam Week Banner (list view) */}
              {examWeekInfo.isExamWeek && (
                <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-blue-50/40 dark:from-blue-500/10 dark:to-transparent border border-blue-200/50 dark:border-blue-500/20 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-500/20">
                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                      {t('exam.examWeek')} — {examWeekInfo.examTypeLabel}
                    </span>
                    <p className="text-xs text-blue-500 dark:text-blue-400">
                      {t('exam.examWeekDescList')}
                    </p>
                  </div>
                </div>
              )}

              {examWeekInfo.isExamWeek ? (
                // Exam week: show exam cards instead of course accordion
                exams.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100/60 dark:bg-red-500/10 flex items-center justify-center">
                      <GraduationCap className="w-8 h-8 text-red-500 dark:text-red-400" />
                    </div>
                    <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
                      {t('exam.notFound')}
                    </h2>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      {t('exam.noExamsThisWeek')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...exams].sort((a, b) => a.startDateTime.localeCompare(b.startDateTime)).map(exam => (
                      <GlassCard key={exam.id} variant="light" padding="md" className="border-l-3 border-l-red-500">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge variant="outline" size="xs">{exam.courseCode}</Badge>
                              <Badge variant="error" size="xs">{exam.examTypeName}</Badge>
                            </div>
                            <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                              {exam.courseName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                              <span className="flex items-center gap-1">
                                <CalendarDays className="w-3.5 h-3.5" />
                                {new Date(exam.startDateTime).toLocaleDateString('tr-TR')}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {exam.startTime?.slice(0, 5)} - {exam.endTime?.slice(0, 5)}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" />
                                {exam.classroomName}
                              </span>
                              {exam.teacherName && (
                                <span className="flex items-center gap-1">
                                  <GraduationCap className="w-3.5 h-3.5" />
                                  {exam.teacherName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                )
              ) : (
                // Normal week: show course accordion
                courses.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
                      <BookOpen className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    </div>
                    <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
                      {t('courses.notFound')}
                    </h2>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      {t('courses.noCoursesEnrolled')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {courses.map(course => (
                      <div key={course.courseId}>
                        <CourseAccordionItem
                          course={course}
                          isExpanded={expandedCourseId === course.courseId}
                          onToggle={() => toggleCourse(course.courseId)}
                        />
                      </div>
                    ))}
                  </div>
                )
              )}
            </>
          ) : (
            // Schedule View - Weekly Calendar
            calendarSessions.length === 0 && examCalendarSessions.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-navy-100/60 dark:bg-mtu-navy-500/10 flex items-center justify-center">
                  <CalendarDays className="w-8 h-8 text-mtu-navy-500 dark:text-mtu-navy-300" />
                </div>
                <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
                  {t('courses.scheduleNotFound')}
                </h2>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  {t('courses.noScheduleSessions')}
                </p>
              </div>
            ) : (
              <StudentWeeklyCalendar
                sessions={calendarSessions}
                examSessions={examCalendarSessions}
                semester={currentSemester}
                onSessionClick={handleCalendarSessionClick}
                weekOffset={weekOffset}
                onWeekChange={setWeekOffset}
              />
            )
          )}
        </motion.div>

        {/* Calendar Session Detail Modal */}
        <CalendarSessionModal
          session={selectedCalendarSession}
          onClose={() => setSelectedCalendarSession(null)}
        />

        {/* Loading overlay for refetch */}
        {isLoading && courses.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
          >
            <Spinner size="sm" className="text-white" />
            {t('common.loading')}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

