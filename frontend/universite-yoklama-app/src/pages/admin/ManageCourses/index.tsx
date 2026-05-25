import { getNow } from '@/utils/timeUtils';
'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Pagination } from '@/components/atoms/Pagination';
import { ConfirmModal } from '@/components/organisms/Modal';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { coursesApi } from '@/services/api';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { toast } from '@/components/molecules/Toast';
import * as XLSX from 'xlsx-js-style';
import { createStyledSheet } from '@/utils/excelExport';

import CourseFilters from './components/CourseFilters';
import CourseTable from './components/CourseTable';
import CreateCourseModal from './components/CreateCourseModal';
import EditCourseModal from './components/EditCourseModal';
import CourseStudentsModal from './components/CourseStudentsModal';
import CourseDetailDrawer from './components/CourseDetailDrawer';
import CopyCourseToSemesterModal from './components/CopyCourseToSemesterModal';

import { useManageCourses } from './hooks/useManageCourses';

import type { Course, CourseFiltersState } from './types';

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

export default function ManageCourses() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [studentsModalCourse, setStudentsModalCourse] = useState<Course | null>(null);
  const [detailDrawerCourse, setDetailDrawerCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [copyingCourse, setCopyingCourse] = useState<Course | null>(null);
  const [_isLoadingCourseDetails, setIsLoadingCourseDetails] = useState(false);

  const { currentSemester } = useCurrentSemester();
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(null);

  const {
    courses,
    teachers,
    classrooms,
    filters,
    setFilters,
    page,
    setPage,
    pageSize,
    totalCount,
    totalPages,
    isLoading,
    error,
    refetch,
  } = useManageCourses(selectedSemesterId);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => coursesApi.delete(id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success(t('admin.courseDeletedSuccess'));
      setDeletingCourse(null);
      setDetailDrawerCourse(null);
    },
    onError: (error: any) => {

      toast.error(error.response?.data?.error || error.response?.data?.message || t('admin.courseDeletedError'));
    },
  });

  const handleFilterChange = (newFilters: CourseFiltersState) => {
  
    setFilters(newFilters);
  };

  const handleEdit = useCallback(async (course: Course) => {

    setDetailDrawerCourse(null);
    setIsLoadingCourseDetails(true);
    try {
      const fullCourse = await coursesApi.getById(course.id);
      setEditingCourse(fullCourse);
    } catch (error) {
      toast.error(t('admin.courseDetailsLoadError'));
    } finally {
      setIsLoadingCourseDetails(false);
    }
  }, [t]);

  const handleDelete = (course: Course) => {
  
    setDeletingCourse(course);
  };

  const handleManageStudents = (course: Course) => {
  
    setStudentsModalCourse(course);
    setDetailDrawerCourse(null);
  };

  const handleViewDetails = (course: Course) => {
  
    setDetailDrawerCourse(course);
  };

  const handleExportCoursesCSV = () => {

    if (courses.length === 0) {
      toast.warning(t('admin.noExportData'));
      return;
    }

    const typeLabels: Record<string, string> = {
      Theoretical: t('admin.courseTypeTheoretical'),
      Practical: t('admin.courseTypePractical'),
      Both: t('admin.courseTypeBoth'),
    };

    const wb = XLSX.utils.book_new();
    const ws = createStyledSheet({
      title: t('admin.courseListTitle'),
      subtitle: t('admin.courseListSubtitle'),
      headers: ['#', t('admin.courseColumnCode'), t('admin.courseColumnName'), t('admin.courseColumnTeacher'), t('admin.courseColumnType'), t('admin.courseColumnStudents'), t('admin.courseColumnStatus')],
      data: courses.map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        c.teacherName || '-',
        typeLabels[c.courseType] || c.courseType,
        c.studentCount,
        c.isActive ? t('common.active') : t('common.inactive'),
      ]),
      percentCols: [],
      colWidths: [5, 14, 35, 28, 12, 16, 10],
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Dersler');
    XLSX.writeFile(wb, `ders_listesi_${getNow().toISOString().slice(0, 10)}.xlsx`);
    toast.success(t('admin.studentListExport'));
  };

  if (isLoading && !courses.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">{t('admin.coursesLoading')}</p>
        </div>
      </div>
    );
  }

  if (error && !courses.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">{t('admin.errorTitle')}</h2>
          <p className="text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="primary" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('admin.retryButton')}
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
      {}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <BookOpen className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            {t('admin.courseManagement')}
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {t('admin.courseManagementDesc')}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {}
          <SemesterSelector
            value={selectedSemesterId ?? currentSemester?.id ?? null}
            onChange={setSelectedSemesterId}
            showCurrentBadge
            compact
          />
          <Badge variant="primary" size="md">
            {totalCount} {t('admin.courseCount')}
          </Badge>
          <Button
            variant="secondary"
            onClick={handleExportCoursesCSV}
            title={t('admin.courseListExport')}
          >
            {t('admin.courseListExport')}
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >

            {t('admin.newCourse')}
          </Button>
        </div>
      </motion.div>

      {}
      <div>
        <GlassCard variant="default" padding="md" shadow="sm">
          <CourseFilters
            filters={filters}
            teachers={teachers}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </div>

      {}
      <div>
        <GlassCard variant="colored" padding="none" className="overflow-hidden">
          <CourseTable
            courses={courses}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onManageStudents={handleManageStudents}
            onView={handleViewDetails}
            onCopyToSemester={(c) => setCopyingCourse(c)}
          />
          {totalPages > 1 && (
            <div className="px-6 pb-4 border-t border-mtu-turquoise-100/30 dark:border-mtu-navy-700/30">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalCount={totalCount}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </div>
          )}
        </GlassCard>
      </div>

      {}
      {showCreateModal && (
        <CreateCourseModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
  
            setShowCreateModal(false);
            refetch();
          }}
          teachers={teachers}
          classrooms={classrooms}
        />
      )}

      {}
      {editingCourse && (
        <EditCourseModal
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onSuccess={() => {
  
            setEditingCourse(null);
            refetch();
          }}
          teachers={teachers}
          classrooms={classrooms}
        />
      )}

      {}
      {studentsModalCourse && (
        <CourseStudentsModal
          course={studentsModalCourse}
          onClose={() => setStudentsModalCourse(null)}
        />
      )}

      {}
      {detailDrawerCourse && (
        <CourseDetailDrawer
          course={detailDrawerCourse}
          onClose={() => setDetailDrawerCourse(null)}
          onEdit={() => handleEdit(detailDrawerCourse)}
          onDelete={() => handleDelete(detailDrawerCourse)}
          onManageStudents={() => handleManageStudents(detailDrawerCourse)}
        />
      )}

      {}
      {copyingCourse && (
        <CopyCourseToSemesterModal
          course={copyingCourse}
          onClose={() => setCopyingCourse(null)}
          onSuccess={() => {
            setCopyingCourse(null);
            refetch();
          }}
        />
      )}

      {}
      <ConfirmModal
        isOpen={!!deletingCourse}
        onClose={() => setDeletingCourse(null)}
        onConfirm={() => {

          if (deletingCourse) {
            deleteMutation.mutate(deletingCourse.id);
          }
        }}
        title={t('admin.courseDeleteConfirmTitle')}
        description={t('admin.courseDeleteConfirmDesc', { courseName: deletingCourse?.courseName || '' })}
        confirmText={t('admin.confirmDeleteBtn')}
        cancelText={t('admin.cancelDeleteBtn')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}

