'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Pagination } from '@/components/atoms/Pagination';
import { ConfirmModal } from '@/components/organisms/Modal';
import { usersApi, coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';
import { createStyledSheet } from '@/utils/excelExport';
import * as XLSX from 'xlsx-js-style';
import type { ApiError } from '@/types/api.types';

// Components
import TeacherFilters from './components/TeacherFilters';
import TeacherTable from './components/TeacherTable';
import TeacherDetailDrawer from './components/TeacherDetailDrawer';
import AssignCoursesModal from './components/AssignCoursesModal';

// Hook
import { useManageTeachers } from './hooks/useManageTeachers';

// Types
import type { Teacher, TeacherFilters as FilterType } from './types';

export default function ManageTeachers() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
  });
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modal states
  const [detailDrawerTeacher, setDetailDrawerTeacher] = useState<Teacher | null>(null);
  const [assignCoursesTeacher, setAssignCoursesTeacher] = useState<Teacher | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | null>(null);

  // Fetch data
  const {
    teachers,
    totalCount,
    totalPages,
    isLoading,
    error,
    refetch,
  } = useManageTeachers({ ...filters, page, pageSize });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success(t('admin.teacherDeleteSuccess'));
      setDeletingTeacher(null);
      setDetailDrawerTeacher(null);
    },
    onError: (error: ApiError) => {

      toast.error(error.response?.data?.error || error.response?.data?.message || t('admin.teacherDeleteError'));
    },
  });

  // Handlers
  const handleFilterChange = (newFilters: FilterType) => {
  
    setFilters(newFilters);
    setPage(1);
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

  const handleExportExcel = async () => {

    if (!teachers || teachers.length === 0) return;
    toast.info(t('admin.teacherExcelPreparing'));
    try {
      const allCourses = await Promise.all(teachers.map(t => coursesApi.getByTeacher(t.id)));
      const headers = [t('admin.teacherColumnName'), t('auth.email'), t('admin.studentColumnDepartment'), t('admin.studentColumnCode'), t('admin.studentColumnCourseName')];
      const data: string[][] = [];
      teachers.forEach((t, i) => {

        const name = t.fullName || `${t.firstName} ${t.lastName}`.trim();
        const courses = allCourses[i] ?? [];
        if (!courses.length) {
          data.push([name, t.email, t.departmentName || '-', '-', '-']);
        } else {
          courses.forEach(c => {

            data.push([name, t.email, t.departmentName || '-', c.courseCode, c.courseName]);
          });
        }
      });
      const wb = XLSX.utils.book_new();
      const ws = createStyledSheet({
        title: t('admin.teacherExcelTemplate'),
        headers,
        data,
        percentCols: [],
      });
      XLSX.utils.book_append_sheet(wb, ws, 'Öğretmenler');
      XLSX.writeFile(wb, `Ogretmen_Listesi_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success(t('admin.teacherExcelExported'));
    } catch {
      toast.error(t('admin.teacherExcelError'));
    }
  };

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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="primary" onClick={() => refetch()}>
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
            Öğretmen Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm öğretmenleri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="primary" size="md">
            {totalCount} öğretmen
          </Badge>
          <Button
            variant="action"
            onClick={handleExportExcel}
          >
            Excel İndir
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" padding="md" shadow="sm" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <TeacherFilters
            filters={filters}
            onChange={handleFilterChange}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="colored" padding="none" className="overflow-hidden">
          <TeacherTable
            teachers={teachers}
            isLoading={isLoading}
            onDelete={handleDelete}
            onAssignCourses={handleAssignCourses}
            onViewDetails={handleViewDetails}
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
      </motion.div>

      {/* Detail Drawer */}
      {detailDrawerTeacher && (
        <TeacherDetailDrawer
          teacher={detailDrawerTeacher}
          onClose={() => setDetailDrawerTeacher(null)}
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
