'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Plus,
  RefreshCw,
  Download,
  Upload,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Pagination } from '@/components/atoms/Pagination';
import { ConfirmModal } from '@/components/organisms/Modal';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import * as XLSX from 'xlsx-js-style';
import { createStyledSheet } from '@/utils/excelExport';

// Components
import CourseFilters from './components/CourseFilters';
import CourseTable from './components/CourseTable';
import CreateCourseModal from './components/CreateCourseModal';
import EditCourseModal from './components/EditCourseModal';
import CourseStudentsModal from './components/CourseStudentsModal';
import CourseDetailDrawer from './components/CourseDetailDrawer';

// Hook
import { useManageCourses } from './hooks/useManageCourses';

// Types
import type { Course, CourseFiltersState } from './types';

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

export default function ManageCourses() {
  const queryClient = useQueryClient();

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [studentsModalCourse, setStudentsModalCourse] = useState<Course | null>(null);
  const [detailDrawerCourse, setDetailDrawerCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [isLoadingCourseDetails, setIsLoadingCourseDetails] = useState(false);

  // Fetch data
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
  } = useManageCourses();

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => coursesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      toast.success('Ders başarıyla silindi');
      setDeletingCourse(null);
      setDetailDrawerCourse(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Ders silinemedi');
    },
  });

  // Handlers
  const handleFilterChange = (newFilters: CourseFiltersState) => {
    setFilters(newFilters);
  };

  const handleEdit = useCallback(async (course: Course) => {
    setDetailDrawerCourse(null);
    setIsLoadingCourseDetails(true);
    try {
      // Tam ders detayını çek (sessionTemplates dahil)
      const fullCourse = await coursesApi.getById(course.id);
      setEditingCourse(fullCourse);
    } catch (error) {
      toast.error('Ders detayları yüklenemedi');
    } finally {
      setIsLoadingCourseDetails(false);
    }
  }, []);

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

  // Course list XLSX export
  const handleExportCoursesCSV = () => {
    if (courses.length === 0) {
      toast.warning('Dışa aktarılacak ders yok');
      return;
    }

    const typeLabels: Record<string, string> = {
      Theoretical: 'Teorik',
      Practical: 'Uygulama',
      Both: 'Karma',
    };

    const wb = XLSX.utils.book_new();
    const ws = createStyledSheet({
      title: 'Ders Listesi — Malatya Turgut Özal Üniversitesi',
      subtitle: 'Bölüm Ders Yönetimi',
      headers: ['#', 'Ders Kodu', 'Ders Adı', 'Öğretmen', 'Tip', 'Öğrenci Sayısı', 'Durum'],
      data: courses.map((c, i) => [
        i + 1,
        c.courseCode,
        c.courseName,
        c.teacherName || '-',
        typeLabels[c.courseType] || c.courseType,
        c.studentCount,
        c.isActive ? 'Aktif' : 'Pasif',
      ]),
      percentCols: [],
      colWidths: [5, 14, 35, 28, 12, 16, 10],
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Dersler');
    XLSX.writeFile(wb, `ders_listesi_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Ders listesi indirildi');
  };

  // Loading state
  if (isLoading && !courses.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Dersler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !courses.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="primary" onClick={() => refetch()}>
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <BookOpen className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Ders Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm dersleri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="primary" size="md">
            {totalCount} ders
          </Badge>
          <Button
            variant="secondary"
            onClick={handleExportCoursesCSV}
            title="Ders Listesini CSV Olarak İndir"
          >
            Ders Listesi
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
          
            Yeni Ders
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <div>
        <GlassCard variant="default" padding="md" shadow="sm">
          <CourseFilters
            filters={filters}
            teachers={teachers}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </div>

      {/* Table */}
      <div>
        <GlassCard variant="colored" padding="none" className="overflow-hidden">
          <CourseTable
            courses={courses}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onManageStudents={handleManageStudents}
            onView={handleViewDetails}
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

      {/* Create Modal */}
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

      {/* Edit Modal */}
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

      {/* Students Modal */}
      {studentsModalCourse && (
        <CourseStudentsModal
          course={studentsModalCourse}
          onClose={() => setStudentsModalCourse(null)}
        />
      )}

      {/* Detail Drawer */}
      {detailDrawerCourse && (
        <CourseDetailDrawer
          course={detailDrawerCourse}
          onClose={() => setDetailDrawerCourse(null)}
          onEdit={() => handleEdit(detailDrawerCourse)}
          onDelete={() => handleDelete(detailDrawerCourse)}
          onManageStudents={() => handleManageStudents(detailDrawerCourse)}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingCourse}
        onClose={() => setDeletingCourse(null)}
        onConfirm={() => {
          if (deletingCourse) {
            deleteMutation.mutate(deletingCourse.id);
          }
        }}
        title="Dersi Sil"
        description={`"${deletingCourse?.courseName}" dersini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
