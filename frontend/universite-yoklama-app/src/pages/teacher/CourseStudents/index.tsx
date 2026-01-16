'use client';

import { motion } from 'framer-motion';
import { RefreshCw, Users, ChevronDown, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';

// Components
import StudentStats from './components/StudentStats';
import StudentFilters from './components/StudentFilters';
import StudentTable from './components/StudentTable';
import StudentDetailModal from './components/StudentDetailModal';

// Hook
import { useCourseStudents } from './hooks/useCourseStudents';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function CourseStudents() {
  const { user } = useAuth();

  const {
    courses,
    students,
    selectedCourseId,
    stats,
    filters,
    setSearchQuery,
    setStatusFilter,
    setFilters,
    resetFilters,
    selectCourse,
    isLoadingCourses,
    isLoadingStudents,
    isLoadingDetail,
    error,
    selectedStudent,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
    refetch,
  } = useCourseStudents(user?.id);

  // Get selected course
  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  // Student counts for filters
  const studentCounts = {
    all: stats.totalStudents,
    Excellent: stats.excellent,
    Good: stats.good,
    Warning: stats.warning,
    Critical: stats.critical,
  };

  // Loading state
  if (isLoadingCourses && courses.length === 0) {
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
  if (error && students.length === 0) {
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
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Users className="w-7 h-7 text-mtu-turquoise-400" />
            Ders Öğrencileri
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Derslerinize kayıtlı öğrencileri görüntüleyin
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isLoadingStudents}
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingStudents ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </motion.div>

      {/* Course Selector */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-mtu-gray-400" />
              <span className="font-medium text-white">Ders:</span>
            </div>
            <div className="relative flex-1 max-w-md">
              <select
                value={selectedCourseId || ''}
                onChange={(e) => selectCourse(parseInt(e.target.value, 10))}
                className="w-full h-11 px-4 pr-10 rounded-xl bg-white/5 border border-white/10 text-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
              >
                {courses.map(course => (
                  <option key={course.id} value={course.id} className="bg-mtu-navy-800">
                    {course.courseCode} - {course.courseName}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400 pointer-events-none" />
            </div>
            {selectedCourse && (
              <Badge variant="outline" size="sm">
                {selectedCourse.studentCount || 0} öğrenci
              </Badge>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Stats */}
      {!isLoadingStudents && (
        <motion.div variants={itemVariants}>
          <StudentStats stats={stats} />
        </motion.div>
      )}

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <StudentFilters
            filters={filters}
            onSearchChange={setSearchQuery}
            onStatusChange={setStatusFilter}
            onFiltersChange={setFilters}
            onClearFilters={resetFilters}
            studentCounts={studentCounts}
          />
        </GlassCard>
      </motion.div>

      {/* Students Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <StudentTable
            students={students}
            onViewDetail={openDetailModal}
            isLoading={isLoadingStudents}
          />
        </GlassCard>
      </motion.div>

      {/* Detail Modal */}
      <StudentDetailModal
        isOpen={isDetailModalOpen}
        onClose={closeDetailModal}
        student={selectedStudent}
        isLoading={isLoadingDetail}
      />
    </motion.div>
  );
}
