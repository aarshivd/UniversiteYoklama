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
    departmentId: undefined,
    facultyId: undefined,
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
    faculties,
    departments,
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
      toast.error(error.response?.data?.message || 'Öğrenci silinemedi');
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

  // Map faculties and departments for forms
  const facultyList = faculties.map((f) => ({ id: f.id, name: f.name }));
  const departmentList = departments.map((d) => ({
    id: d.id,
    name: d.name,
    facultyId: d.facultyId,
  }));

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
            <Users className="w-7 h-7 text-mtu-turquoise-400" />
            Öğrenci Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm öğrencileri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Badge variant="info" size="md">
            {students.length} öğrenci
          </Badge>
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
            variant="outline"
            onClick={() => setShowImportModal(true)}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <Upload className="w-4 h-4 mr-2" />
            İçe Aktar
          </Button>
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Öğrenci
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <StudentFilters
            filters={filters}
            faculties={facultyList}
            departments={departmentList}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="strong" padding="none" className="overflow-hidden">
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
          faculties={facultyList}
          departments={departmentList}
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
          faculties={facultyList}
          departments={departmentList}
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
          faculties={facultyList}
          departments={departmentList}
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
