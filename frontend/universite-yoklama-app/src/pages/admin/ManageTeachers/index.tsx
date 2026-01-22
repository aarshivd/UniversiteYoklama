'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';
import type { ApiError } from '@/types/api.types';

// Components
import TeacherFilters from './components/TeacherFilters';
import TeacherTable from './components/TeacherTable';
import CreateTeacherModal from './components/CreateTeacherModal';
import EditTeacherModal from './components/EditTeacherModal';
import TeacherDetailDrawer from './components/TeacherDetailDrawer';
import AssignCoursesModal from './components/AssignCoursesModal';

// Hook
import { useManageTeachers } from './hooks/useManageTeachers';

// Types
import type { Teacher, TeacherFilters as FilterType } from './types';

export default function ManageTeachers() {
  const queryClient = useQueryClient();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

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
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [detailDrawerTeacher, setDetailDrawerTeacher] = useState<Teacher | null>(null);
  const [assignCoursesTeacher, setAssignCoursesTeacher] = useState<Teacher | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | null>(null);

  // Fetch data
  const {
    teachers,
    faculties,
    departments,
    isLoading,
    error,
    refetch,
  } = useManageTeachers({ ...filters, page, pageSize });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Öğretmen başarıyla silindi');
      setDeletingTeacher(null);
      setDetailDrawerTeacher(null);
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.message || 'Öğretmen silinemedi');
    },
  });

  // Handlers
  const handleFilterChange = (newFilters: FilterType) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setDetailDrawerTeacher(null);
  };

  const handleDelete = (teacher: Teacher) => {
    setDeletingTeacher(teacher);
  };

  const handleAssignCourses = (teacher: Teacher) => {
    setAssignCoursesTeacher(teacher);
    setDetailDrawerTeacher(null);
  };

  const handleViewDetails = (teacher: Teacher) => {
    setDetailDrawerTeacher(teacher);
  };

  // Map faculties and departments for forms
  const facultyList = faculties.map((f) => ({ id: f.id, name: f.name }));
  const departmentList = departments.map((d) => ({
    id: d.id,
    name: d.name,
    facultyId: d.facultyId,
  }));

  // Loading state
  if (isLoading && !teachers.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Öğretmenler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !teachers.length) {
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
            Öğretmen Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm öğretmenleri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="info" size="md">
            {teachers.length} öğretmen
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
            variant="primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Yeni Öğretmen
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <TeacherFilters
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
          <TeacherTable
            teachers={teachers}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onAssignCourses={handleAssignCourses}
            onViewDetails={handleViewDetails}
          />
        </GlassCard>
      </motion.div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateTeacherModal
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
      {editingTeacher && (
        <EditTeacherModal
          teacher={editingTeacher}
          onClose={() => setEditingTeacher(null)}
          onSuccess={() => {
            setEditingTeacher(null);
            refetch();
          }}
          faculties={facultyList}
          departments={departmentList}
        />
      )}

      {/* Detail Drawer */}
      {detailDrawerTeacher && (
        <TeacherDetailDrawer
          teacher={detailDrawerTeacher}
          onClose={() => setDetailDrawerTeacher(null)}
          onEdit={() => handleEdit(detailDrawerTeacher)}
          onDelete={() => handleDelete(detailDrawerTeacher)}
          onAssignCourses={() => handleAssignCourses(detailDrawerTeacher)}
        />
      )}

      {/* Assign Courses Modal */}
      {assignCoursesTeacher && (
        <AssignCoursesModal
          teacher={assignCoursesTeacher}
          onClose={() => setAssignCoursesTeacher(null)}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingTeacher}
        onClose={() => setDeletingTeacher(null)}
        onConfirm={() => {
          if (deletingTeacher) {
            deleteMutation.mutate(deletingTeacher.id);
          }
        }}
        title="Öğretmeni Sil"
        description={`"${deletingTeacher?.firstName} ${deletingTeacher?.lastName}" öğretmenini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
