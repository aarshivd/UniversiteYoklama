'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Search, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { SearchBar } from '@/components/molecules/SearchBar';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { useDebounce } from '@/hooks/useDebounce';

// Local components
import CourseFilters from './components/CourseFilters';
import CourseDetailModal from './components/CourseDetailModal';

// Local hook
import { useStudentCourses } from './hooks/useStudentCourses';

// Types
import type { FilterStatus, StudentCourse } from './types';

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

const statusConfig = {
  Excellent: { label: 'M\u00fckemmel', variant: 'success' as const, bgClass: 'bg-emerald-500/10 border-emerald-500/30' },
  Good: { label: '\u0130yi', variant: 'info' as const, bgClass: 'bg-blue-500/10 border-blue-500/30' },
  Warning: { label: 'Dikkat', variant: 'warning' as const, bgClass: 'bg-amber-500/10 border-amber-500/30' },
  Critical: { label: 'Kritik', variant: 'error' as const, bgClass: 'bg-red-500/10 border-red-500/30' },
};

export default function MyCourses() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [selectedCourse, setSelectedCourse] = useState<StudentCourse | null>(null);

  const debouncedSearch = useDebounce(searchQuery, 300);

  const { courses, isLoading, error, refetch } = useStudentCourses(user?.id);

  // Filter courses
  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      // Search filter
      const matchesSearch = debouncedSearch === '' ||
        course.courseName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        course.courseCode.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        course.teacherName.toLowerCase().includes(debouncedSearch.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && course.status !== 'Critical') ||
        (statusFilter === 'at-risk' && (course.status === 'Warning' || course.status === 'Critical'));

      return matchesSearch && matchesStatus;
    });
  }, [courses, debouncedSearch, statusFilter]);

  // Count courses by status
  const counts = useMemo(() => ({
    all: courses.length,
    active: courses.filter(c => c.status !== 'Critical').length,
    atRisk: courses.filter(c => c.status === 'Warning' || c.status === 'Critical').length,
  }), [courses]);

  // Loading state
  if (isLoading && courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Dersler y\u00fckleniyor...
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
            Bir Hata Olu\u015ftu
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
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
            Derslerim
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {courses.length} ders kay\u0131tl\u0131
          </p>
        </div>

        {counts.atRisk > 0 && (
          <Badge variant="warning" size="md" className="flex items-center gap-1">
            <AlertTriangle className="w-4 h-4" />
            {counts.atRisk} riskli ders
          </Badge>
        )}
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Ders ad\u0131 veya kodu ara..."
              />
            </div>
            <CourseFilters
              value={statusFilter}
              onChange={setStatusFilter}
              counts={counts}
            />
          </div>
        </GlassCard>
      </motion.div>

      {/* Course Grid */}
      {filteredCourses.length === 0 ? (
        <motion.div variants={itemVariants}>
          <EmptyState
            icon={BookOpen}
            title={debouncedSearch ? 'Sonu\u00e7 bulunamad\u0131' : 'Ders bulunamad\u0131'}
            description={
              debouncedSearch
                ? `"${debouncedSearch}" i\u00e7in sonu\u00e7 bulunamad\u0131`
                : 'Hen\u00fcz kay\u0131tl\u0131 oldu\u011funuz ders bulunmuyor'
            }
          />
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          {filteredCourses.map((course) => {
            const config = statusConfig[course.status];

            return (
              <motion.div
                key={course.courseId}
                variants={itemVariants}
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <GlassCard
                  variant="default"
                  padding="none"
                  hover="glow"
                  className={`cursor-pointer border ${config.bgClass}`}
                  onClick={() => setSelectedCourse(course)}
                >
                  <div className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <Badge variant="outline" size="sm">
                        {course.courseCode}
                      </Badge>
                      <Badge variant={config.variant} size="sm">
                        {config.label}
                      </Badge>
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-semibold text-white mb-1 line-clamp-2">
                      {course.courseName}
                    </h3>
                    <p className="text-sm text-mtu-gray-400 mb-4">
                      {course.teacherName}
                    </p>

                    {/* Stats */}
                    <div className="flex items-center justify-between pt-4 border-t border-white/10">
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <div className="text-lg font-bold text-white">
                            {course.attendanceRate.toFixed(0)}%
                          </div>
                          <div className="text-xs text-mtu-gray-400">Kat\u0131l\u0131m</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-white">
                            {course.attendedSessions}/{course.totalSessions}
                          </div>
                          <div className="text-xs text-mtu-gray-400">Oturum</div>
                        </div>
                      </div>

                      {/* Risk indicator */}
                      {course.missedSessions > 0 && (
                        <div className="flex items-center gap-1 text-red-400">
                          <span className="text-sm font-medium">-{course.missedSessions}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Course Detail Modal */}
      <CourseDetailModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />

      {/* Loading overlay for refetch */}
      {isLoading && courses.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          G\u00fcncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
