'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, AlertTriangle, List, CalendarDays } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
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
  const { user } = useAuth();
  const { courses, calendarSessions, isLoading, error, refetch } = useStudentCourses(user?.id);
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
            <AlertTriangle className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            Tekrar Dene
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
                      Derslerim
                    </h1>
                    <p className="text-mtu-gray-300 dark:text-mtu-gray-400 mt-0.5">
                      {courses.length} ders kayıtlı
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
                    title="Liste Görünümü"
                  >
                    <List className="w-4 h-4" />
                    <span className="hidden sm:inline">Liste</span>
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
                    title="Program Görünümü"
                  >
                    <CalendarDays className="w-4 h-4" />
                    <span className="hidden sm:inline">Program</span>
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
            Güncelleniyor...
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

