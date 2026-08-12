'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen, List, CalendarDays, AlertTriangle, Info, Clock, MapPin, GraduationCap,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSelectedSemester } from '@/hooks/useSemesters';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { cn } from '@/utils/cn';

import CourseFilters from './components/CourseFilters';
import TeacherCourseAccordionItem from './components/TeacherCourseAccordionItem';
import TeacherWeeklyCalendar from './components/TeacherWeeklyCalendar';
import TeacherCalendarSessionModal from './components/TeacherCalendarSessionModal';
import CourseSessionsModal from './components/CourseSessionsModal';

import { useTeacherCourses } from './hooks/useTeacherCourses';

import type { TeacherCourse, TeacherCalendarSession, ViewMode } from './types';

export default function MyCourses() {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedCourse, setSelectedCourse] = useState<TeacherCourse | null>(null);
  const [selectedCalendarSession, setSelectedCalendarSession] = useState<TeacherCalendarSession | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  const { selectedSemester, selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();
  const {
    filteredCourses,
    calendarSessions,
    exams,
    examCalendarSessions,
    examWeekInfo,
    summary,
    filters,
    setSearchQuery,
    setFilters,
    isLoading,
    error,
    refetch,
  } = useTeacherCourses(user?.id, selectedSemesterId, selectedSemester);

  const toggleCourse = (courseId: number) => {
    setExpandedCourseId(prev => prev === courseId ? null : courseId);
  };

  const handleCalendarSessionClick = (session: TeacherCalendarSession) => {
    setSelectedCalendarSession(session);
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      courseType: 'all',
      sortBy: 'name',
      sortOrder: 'asc',
    });
  };

  if (isLoading && filteredCourses.length === 0) {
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

  if (error && filteredCourses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="default" padding="lg" className="max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/15 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('dashboard.errorOccurred')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl bg-mtu-turquoise-500 text-white text-sm font-medium hover:bg-mtu-turquoise-600 transition-colors"
          >
            {t('auth.retry')}
          </button>
        </GlassCard>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 text-white shadow-lg shadow-mtu-turquoise-500/25 shrink-0">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white truncate">
              {t('teacher.myScheduleTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('teacher.myScheduleDesc')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
        </div>

        {}
        <div className="flex items-center glass-inner rounded-xl p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              viewMode === 'list'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/25'
                : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5'
            )}
            title={t('teacher.listView')}
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">{t('teacher.listLabel')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('schedule')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              viewMode === 'schedule'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/25'
                : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5'
            )}
            title={t('teacher.scheduleView')}
          >
            <CalendarDays className="w-4 h-4" />
            <span className="hidden sm:inline">{t('courses.schedule')}</span>
          </button>
        </div>
      </div>

      {}
      <motion.div
        key={viewMode}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-5"
      >
        {viewMode === 'list' ? (
          <>
            {}
            {examWeekInfo.isExamWeek && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-blue-50/40 dark:from-blue-500/10 dark:to-transparent border border-blue-200/50 dark:border-blue-500/20 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-500/20">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                    {t('teacher.examWeekBanner', { examTypeLabel: examWeekInfo.examTypeLabel ?? '' })}
                  </span>
                  <p className="text-xs text-blue-500 dark:text-blue-400">
                    {t('teacher.examWeekListNote')}
                  </p>
                </div>
              </div>
            )}

            {examWeekInfo.isExamWeek ? (
              exams.length === 0 ? (
                <EmptyState
                  icon={GraduationCap}
                  title={t('teacher.noExamsFound')}
                  description={t('teacher.noExamsDesc')}
                />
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
              <>
                {}
                <GlassCard variant="light" padding="md">
                  <CourseFilters
                    filters={filters}
                    summary={summary}
                    onSearchChange={setSearchQuery}
                    onClearFilters={handleClearFilters}
                  />
                </GlassCard>

                {}
                {filteredCourses.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title={t('teacher.noCourseFound')}
                    description={
                      filters.search
                        ? t('teacher.noCourseSearchDesc')
                        : t('teacher.noCourseDesc')
                    }
                    action={
                      filters.search
                        ? {
                            label: t('attendance.clearFilters'),
                            onClick: handleClearFilters,
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {filteredCourses.map(course => (
                      <div key={course.id}>
                        <TeacherCourseAccordionItem
                          course={course as TeacherCourse}
                          isExpanded={expandedCourseId === course.id}
                          onToggle={() => toggleCourse(course.id)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          calendarSessions.length === 0 && examCalendarSessions.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={t('teacher.noScheduleFound')}
              description={t('teacher.noScheduleDesc')}
            />
          ) : (
            <TeacherWeeklyCalendar
              sessions={calendarSessions as TeacherCalendarSession[]}
              examSessions={examCalendarSessions as TeacherCalendarSession[]}
              semester={selectedSemester}
              onSessionClick={handleCalendarSessionClick}
              weekOffset={weekOffset}
              onWeekChange={setWeekOffset}
            />
          )
        )}
      </motion.div>

      {}
      {isLoading && filteredCourses.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-4 right-4 px-4 py-2.5 rounded-full bg-gradient-to-r from-mtu-turquoise-500 to-mtu-navy-600 text-white text-sm flex items-center gap-2 shadow-lg shadow-mtu-turquoise-500/25"
        >
          <Spinner size="sm" className="text-white" />
          {t('teacher.updating')}
        </motion.div>
      )}

      {}
      <TeacherCalendarSessionModal
        session={selectedCalendarSession}
        onClose={() => setSelectedCalendarSession(null)}
      />

      {}
      <CourseSessionsModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedCourse(null);
        }}
      />
    </motion.div>
  );
}

