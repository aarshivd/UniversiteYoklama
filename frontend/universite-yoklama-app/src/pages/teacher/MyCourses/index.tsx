'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, BookOpen, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';

// Components
import CourseDetailDrawer from './components/CourseDetailDrawer';
import CourseFilters from './components/CourseFilters';
import TeacherCourseCard from './components/TeacherCourseCard';
// Hooks
import { useTeacherCourses } from './hooks/useTeacherCourses';

// Types
import type { TeacherCourse } from './types';

export default function MyCourses() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const [selectedCourse, setSelectedCourse] = useState<TeacherCourse | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const {
    filteredCourses,
    summary,
    filters,
    setFilters,
    setSearchQuery,
    setStatusFilter,
    isLoading,
    error,
    refetch,
  } = useTeacherCourses(user?.id);

  // Animation variants with reduced motion support
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  const handleStartSession = (courseId: number) => {
    navigate(`/teacher/start-session?courseId=${courseId}`);
  };

  const handleViewDetails = (course: TeacherCourse) => {
    setSelectedCourse(course);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedCourse(null);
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

  // Loading state
  if (isLoading && filteredCourses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="status" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Dersler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && filteredCourses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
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
      <motion.header
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">Derslerim</h1>
          <p className="text-mtu-gray-400">
            {summary.totalCourses} ders, {summary.totalStudents} öğrenci
          </p>
        </div>

        <Button
          variant="turquoise"
          onClick={() => navigate('/teacher/start-session')}
          aria-label="Yeni yoklama oturumu başlat"
        >
          <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
          Yoklama Başlat
        </Button>
      </motion.header>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <CourseFilters
            filters={filters}
            summary={summary}
            onSearchChange={setSearchQuery}
            onStatusChange={setStatusFilter}
            onClearFilters={handleClearFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Course Grid */}
      {filteredCourses.length === 0 ? (
        <motion.div variants={itemVariants}>
          <EmptyState
            icon={BookOpen}
            title="Ders Bulunamadı"
            description={
              filters.search || filters.status !== 'all'
                ? 'Arama kriterlerinize uygun ders bulunamadı.'
                : 'Henüz kayıtlı dersiniz bulunmuyor.'
            }
            action={
              filters.search || filters.status !== 'all'
                ? {
                    label: 'Filtreleri Temizle',
                    onClick: handleClearFilters,
                  }
                : undefined
            }
          />
        </motion.div>
      ) : (
        <motion.section
          variants={itemVariants}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          aria-label="Ders listesi"
        >
          {filteredCourses.map((course) => (
            <motion.div key={course.id} variants={itemVariants}>
              <TeacherCourseCard
                course={course}
                onStartSession={handleStartSession}
                onViewDetails={handleViewDetails}
              />
            </motion.div>
          ))}
        </motion.section>
      )}

      {/* Refresh indicator */}
      {isLoading && filteredCourses.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reducedMotion ? { duration: 0 } : undefined}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
          role="status"
          aria-live="polite"
        >
          <RefreshCw
            className={cn('w-4 h-4', !reducedMotion && 'animate-spin')}
            aria-hidden="true"
          />
          Güncelleniyor...
        </motion.div>
      )}

      {/* Course Detail Drawer */}
      <CourseDetailDrawer
        course={selectedCourse}
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
      />
    </motion.div>
  );
}
