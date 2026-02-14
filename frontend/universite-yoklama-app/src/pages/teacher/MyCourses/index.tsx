'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, BookOpen, List, Table2, Users, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { EmptyState } from '@/components/molecules/EmptyState';
import { DataTable } from '@/components/organisms/DataTable';
import type { Column } from '@/components/organisms/DataTable';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';

// Components
import CourseFilters from './components/CourseFilters';
import CourseListCard from './components/CourseListCard';
import CourseSessionsModal from './components/CourseSessionsModal';

// Hooks
import { useTeacherCourses } from './hooks/useTeacherCourses';

// Types
import type { TeacherCourse, ViewMode } from './types';
import { courseTypeConfig, dayShortNames } from './types';

export default function MyCourses() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();
  const [selectedCourse, setSelectedCourse] = useState<TeacherCourse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');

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

  // Animation variants
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  const handleCourseClick = (course: TeacherCourse) => {
    setSelectedCourse(course);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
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

  // DataTable columns
  const columns = useMemo<Column<TeacherCourse>[]>(() => [
    {
      id: 'code',
      header: 'Kod',
      accessor: 'courseCode',
      sortable: true,
      width: '100px',
      cell: (_value, row) => (
        <Badge variant="outline" size="xs">{row.courseCode}</Badge>
      ),
    },
    {
      id: 'name',
      header: 'Ders Adı',
      accessor: 'courseName',
      sortable: true,
      minWidth: '180px',
      cell: (_value, row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.courseName}</span>
          {row.hasActiveSession && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          )}
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Tür',
      accessor: 'courseType',
      width: '140px',
      cell: (_value, row) => {
        const config = courseTypeConfig[row.courseType];
        return (
          <Badge variant="default" size="xs" className={config.bgColor}>
            <span className={config.color}>{config.label}</span>
          </Badge>
        );
      },
    },
    {
      id: 'schedule',
      header: 'Haftalık Program',
      accessor: (row) => row.scheduleSummary || '',
      minWidth: '200px',
      cell: (_value, row) => {
        if (!row.sessionTemplates?.length) {
          return <span className="text-mtu-gray-500 text-xs">-</span>;
        }
        return (
          <div className="space-y-0.5">
            {row.sessionTemplates.slice(0, 2).map((s, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs">
                <span className="font-medium text-mtu-navy-800 dark:text-mtu-gray-300">
                  {dayShortNames[s.dayOfWeek]}
                </span>
                <span className="text-mtu-gray-500">{s.startTime}-{s.endTime}</span>
                <span className={cn(
                  'text-[10px] font-medium',
                  s.sessionType === 'Theoretical' ? 'text-blue-400' : 'text-purple-400'
                )}>
                  {s.sessionType === 'Theoretical' ? 'T' : 'U'}
                </span>
              </div>
            ))}
            {row.sessionTemplates.length > 2 && (
              <span className="text-[10px] text-mtu-gray-500">+{row.sessionTemplates.length - 2} daha</span>
            )}
          </div>
        );
      },
    },
    {
      id: 'students',
      header: 'Öğrenci',
      accessor: 'studentCount',
      sortable: true,
      align: 'center' as const,
      width: '90px',
      cell: (_value, row) => (
        <div className="flex items-center justify-center gap-1">
          <Users className="w-3.5 h-3.5 text-mtu-gray-400" aria-hidden="true" />
          <span>{row.studentCount}</span>
        </div>
      ),
    },
    {
      id: 'sessions',
      header: 'Oturum',
      accessor: 'totalSessionCount',
      align: 'center' as const,
      width: '90px',
      cell: (_value, row) => (
        <div className="flex items-center justify-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-mtu-gray-400" aria-hidden="true" />
          <span>{row.totalSessionCount}</span>
        </div>
      ),
    },
  ], []);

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
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">Ders Programım</h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {summary.totalCourses} ders, {summary.totalStudents} öğrenci
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-mtu-gray-100 dark:bg-white/5 rounded-lg p-1 border border-mtu-gray-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={cn(
              'p-2 rounded-md transition-all',
              viewMode === 'table'
                ? 'bg-white dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 shadow-sm'
                : 'text-mtu-gray-400 hover:text-mtu-gray-600 dark:hover:text-white'
            )}
            aria-label="Tablo görünümü"
            aria-pressed={viewMode === 'table'}
          >
            <Table2 className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'p-2 rounded-md transition-all',
              viewMode === 'list'
                ? 'bg-white dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 shadow-sm'
                : 'text-mtu-gray-400 hover:text-mtu-gray-600 dark:hover:text-white'
            )}
            aria-label="Liste görünümü"
            aria-pressed={viewMode === 'list'}
          >
            <List className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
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

      {/* Course Content */}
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
      ) : viewMode === 'table' ? (
        <motion.div variants={itemVariants}>
          <DataTable<TeacherCourse>
            data={filteredCourses as TeacherCourse[]}
            columns={columns}
            rowKey="id"
            sortable
            variant="glass"
            size="md"
            onRowClick={handleCourseClick}
            rowClassName="cursor-pointer"
            emptyTitle="Ders bulunamadı"
            emptyDescription="Arama kriterlerinize uygun ders bulunamadı."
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
              <CourseListCard
                course={course}
                onClick={handleCourseClick}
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

      {/* Course Sessions Modal */}
      <CourseSessionsModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </motion.div>
  );
}
