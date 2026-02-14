'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, RefreshCw, List, CalendarDays } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { cn } from '@/utils/cn';

import CourseAccordionItem from './components/CourseAccordionItem';
import StudentWeeklyCalendar from './components/StudentWeeklyCalendar';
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
  const { user } = useAuth();
  const { courses, calendarSessions, isLoading, error, refetch } = useStudentCourses(user?.id);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const toggleCourse = (courseId: number) => {
    setExpandedCourseId(prev => prev === courseId ? null : courseId);
  };

  // When clicking a session in the calendar, switch to list view and expand that course
  const handleCalendarSessionClick = (session: StudentCalendarSession) => {
    setViewMode('list');
    setExpandedCourseId(session.courseId);
  };

  // Loading state
  if (isLoading && courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Dersler yükleniyor...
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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
            Derslerim
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {courses.length} ders kayıtlı
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center border border-mtu-gray-200 dark:border-mtu-navy-700 rounded-lg p-1 bg-mtu-gray-50 dark:bg-mtu-navy-800/50">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'p-2 rounded-md transition-all',
              viewMode === 'list'
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white hover:bg-mtu-gray-100 dark:hover:bg-white/10'
            )}
            title="Liste Görünümü"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('schedule')}
            className={cn(
              'p-2 rounded-md transition-all',
              viewMode === 'schedule'
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white hover:bg-mtu-gray-100 dark:hover:bg-white/10'
            )}
            title="Program Görünümü"
          >
            <CalendarDays className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* Content */}
      {viewMode === 'list' ? (
        // Accordion List View
        courses.length === 0 ? (
          <motion.div variants={itemVariants} className="text-center py-16">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-white/5 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-mtu-gray-400" />
            </div>
            <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
              Ders bulunamadı
            </h2>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              Henüz kayıtlı olduğunuz ders bulunmuyor
            </p>
          </motion.div>
        ) : (
          <motion.div variants={containerVariants} className="space-y-3">
            {courses.map(course => (
              <motion.div key={course.courseId} variants={itemVariants}>
                <CourseAccordionItem
                  course={course}
                  isExpanded={expandedCourseId === course.courseId}
                  onToggle={() => toggleCourse(course.courseId)}
                />
              </motion.div>
            ))}
          </motion.div>
        )
      ) : (
        // Schedule View - Weekly Calendar
        <motion.div variants={itemVariants}>
          {calendarSessions.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-gray-100 dark:bg-white/5 flex items-center justify-center">
                <CalendarDays className="w-8 h-8 text-mtu-gray-400" />
              </div>
              <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
                Program bulunamadı
              </h2>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                Henüz haftalık programınızda oturum bulunmuyor
              </p>
            </div>
          ) : (
            <StudentWeeklyCalendar
              sessions={calendarSessions}
              onSessionClick={handleCalendarSessionClick}
            />
          )}
        </motion.div>
      )}

      {/* Loading overlay for refetch */}
      {isLoading && courses.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          Güncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
