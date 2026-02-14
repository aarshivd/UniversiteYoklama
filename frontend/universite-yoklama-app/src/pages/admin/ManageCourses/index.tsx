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
import { ConfirmModal } from '@/components/organisms/Modal';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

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

  // Course list CSV export
  const handleExportCoursesCSV = () => {
    if (courses.length === 0) {
      toast.warning('Dışa aktarılacak ders yok');
      return;
    }

    const BOM = '\uFEFF';
    const header = 'DersKodu,DersAdı,Öğretmen,Tip,ÖğrenciSayısı,Durum';
    const typeLabels: Record<string, string> = {
      Theoretical: 'Teorik',
      Practical: 'Uygulama',
      Both: 'Karma',
    };
    const rows = courses.map((c) =>
      `${c.courseCode},"${c.courseName}","${c.teacherName}",${typeLabels[c.courseType] || c.courseType},${c.studentCount},${c.isActive ? 'Aktif' : 'Pasif'}`
    );
    const csv = BOM + [header, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ders_listesi.csv';
    link.click();
    URL.revokeObjectURL(url);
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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Bir Hata Oluştu</h2>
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
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-mtu-turquoise-400" />
            Ders Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm dersleri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="info" size="md">
            {courses.length} ders
          </Badge>
          <Button
            variant="outline"
            onClick={handleExportCoursesCSV}
            className="border-white/20 text-white hover:bg-white/10"
            title="Ders Listesini CSV Olarak İndir"
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.info('Toplu ders içe aktarma özelliği henüz desteklenmiyor. Öğrencileri toplu eklemek için ilgili dersin öğrenci yönetimi panelini kullanın.')}
            className="border-white/20 text-white hover:bg-white/10"
            title="Ders Listesi İçe Aktar"
          >
            <Upload className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
            />
            Yenile
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Ders
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <CourseFilters
            filters={filters}
            teachers={teachers}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="strong" padding="none" className="overflow-hidden">
          <CourseTable
            courses={courses}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onManageStudents={handleManageStudents}
            onView={handleViewDetails}
          />
        </GlassCard>
      </motion.div>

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
