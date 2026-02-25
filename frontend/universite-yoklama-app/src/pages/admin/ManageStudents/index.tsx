'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Plus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import StudentFilters from './components/StudentFilters';
import StudentTable from './components/StudentTable';
import CreateStudentModal from './components/CreateStudentModal';
import EditStudentModal from './components/EditStudentModal';
import BulkImportModal from './components/BulkImportModal';
import StudentDetailDrawer from './components/StudentDetailDrawer';
import EnrollCoursesModal from './components/EnrollCoursesModal';

// Hook
import { useManageStudents } from './hooks/useManageStudents';

// Types
import type { Student, StudentFilters as FilterType } from './types';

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

export default function ManageStudents() {
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
    isActive: undefined,
  });
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailDrawerStudent, setDetailDrawerStudent] = useState<Student | null>(null);
  const [enrollCoursesStudent, setEnrollCoursesStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Fetch data
  const {
    students,
    isLoading,
    error,
    refetch,
  } = useManageStudents({ ...filters, page, pageSize });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Öğrenci başarıyla silindi');
      setDeletingStudent(null);
      setDetailDrawerStudent(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Öğrenci silinemedi');
    },
  });

  // Handlers
  const handleFilterChange = (newFilters: FilterType) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setDetailDrawerStudent(null);
  };

  const handleDelete = (student: Student) => {
    setDeletingStudent(student);
  };

  const handleEnrollCourses = (student: Student) => {
    setEnrollCoursesStudent(student);
    setDetailDrawerStudent(null);
  };

  const handleViewDetails = (student: Student) => {
    setDetailDrawerStudent(student);
  };

  // Loading state
  if (isLoading && !students.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Öğrenciler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !students.length) {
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
              <Users className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Öğrenci Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm öğrencileri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Badge variant="primary" size="md">
            {students.length} öğrenci
          </Badge>
          <Button
            variant="action"
            onClick={() => setShowImportModal(true)}
          >
            <Upload className="w-4 h-4 mr-2" />
            İçe Aktar
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
          
            Yeni Öğrenci
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" padding="md" shadow="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <StudentFilters
            filters={filters}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="colored" padding="none" className="overflow-hidden">
          <StudentTable
            students={students}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onEnrollCourses={handleEnrollCourses}
            onViewDetails={handleViewDetails}
          />
        </GlassCard>
      </motion.div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateStudentModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            refetch();
          }}
        />
      )}

      {/* Edit Modal */}
      {editingStudent && (
        <EditStudentModal
          student={editingStudent}
          onClose={() => setEditingStudent(null)}
          onSuccess={() => {
            setEditingStudent(null);
            refetch();
          }}
        />
      )}

      {/* Bulk Import Modal */}
      {showImportModal && (
        <BulkImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            setShowImportModal(false);
            refetch();
          }}
        />
      )}

      {/* Detail Drawer */}
      {detailDrawerStudent && (
        <StudentDetailDrawer
          student={detailDrawerStudent}
          onClose={() => setDetailDrawerStudent(null)}
          onEdit={() => handleEdit(detailDrawerStudent)}
          onDelete={() => handleDelete(detailDrawerStudent)}
          onEnrollCourses={() => handleEnrollCourses(detailDrawerStudent)}
        />
      )}

      {/* Enroll Courses Modal */}
      {enrollCoursesStudent && (
        <EnrollCoursesModal
          student={enrollCoursesStudent}
          onClose={() => setEnrollCoursesStudent(null)}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingStudent}
        onClose={() => setDeletingStudent(null)}
        onConfirm={() => {
          if (deletingStudent) {
            deleteMutation.mutate(deletingStudent.id);
          }
        }}
        title="Öğrenciyi Sil"
        description={`"${deletingStudent?.firstName} ${deletingStudent?.lastName}" öğrencisini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
