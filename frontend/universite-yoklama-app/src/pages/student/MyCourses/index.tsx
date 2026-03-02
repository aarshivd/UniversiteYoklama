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
  const { user } = useAuth();
  const { courses, calendarSessions, isLoading, error, refetch } = useStudentCourses(user?.id);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedCalendarSession, setSelectedCalendarSession] = useState<StudentCalendarSession | null>(null);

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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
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
        <div className="flex items-center border border-mtu-navy-100/50 dark:border-white/10 rounded-lg p-1 bg-mtu-gray-50 dark:bg-mtu-navy-800/50">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'p-2 rounded-md transition-all',
              viewMode === 'list'
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white hover:bg-mtu-navy-50/50 dark:hover:bg-white/8'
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
                : 'text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white hover:bg-mtu-navy-50/50 dark:hover:bg-white/8'
            )}
            title="Program Görünümü"
          >
            <CalendarDays className="w-4 h-4" />
          </button>
        </div>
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
          courses.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              </div>
              <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">
                Ders bulunamadı
              </h2>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                Henüz kayıtlı olduğunuz ders bulunmuyor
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
        ) : (
          // Schedule View - Weekly Calendar
          calendarSessions.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-navy-100/60 dark:bg-mtu-navy-500/10 flex items-center justify-center">
                <CalendarDays className="w-8 h-8 text-mtu-navy-500 dark:text-mtu-navy-300" />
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
          <RefreshCw className="w-4 h-4 animate-spin" />
          Güncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
