'use client';

import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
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
import { createStyledSheet } from '@/utils/excelExport';
import * as XLSX from 'xlsx-js-style';

// Components
import StudentFilters from './components/StudentFilters';
import StudentTable from './components/StudentTable';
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
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
  });
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modal states
  const [detailDrawerStudent, setDetailDrawerStudent] = useState<Student | null>(null);
  const [enrollCoursesStudent, setEnrollCoursesStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Fetch data
  const {
    students,
    totalCount,
    totalPages,
    isLoading,
    error,
    refetch,
  } = useManageStudents({ ...filters, page, pageSize });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success(t('admin.studentDeleteSuccess'));
      setDeletingStudent(null);
      setDetailDrawerStudent(null);
    },
    onError: (error: any) => {

      toast.error(error.response?.data?.error || error.response?.data?.message || t('admin.studentDeleteError'));
    },
  });

  // Handlers
  const handleFilterChange = (newFilters: FilterType) => {
  
    setFilters(newFilters);
    setPage(1);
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

  const handleExportExcel = async () => {

    if (!students || students.length === 0) return;
    toast.info(t('admin.studentExcelPreparing'));
    try {
      const allCourses = await Promise.all(students.map(s => coursesApi.getByStudent(s.id)));
      const headers = [t('admin.studentColumnName'), t('admin.studentColumnNumber'), t('auth.email'), t('admin.studentColumnDepartment'), t('admin.studentColumnCode'), t('admin.studentColumnCourseName'), t('admin.studentColumnTeacher')];
      const data: string[][] = [];
      students.forEach((s, i) => {

        const name = s.fullName || `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || '-';
        const courses = allCourses[i] ?? [];
        if (!courses.length) {
          data.push([name, s.studentNumber || '-', s.email, s.departmentName || '-', '-', '-', '-']);
        } else {
          courses.forEach(c => {

            data.push([name, s.studentNumber || '-', s.email, s.departmentName || '-',
              c.courseCode, c.courseName, c.teacherName || '-']);
          });
        }
      });
      const wb = XLSX.utils.book_new();
      const ws = createStyledSheet({
        title: t('admin.studentExcelTemplate'),
        headers,
        data,
        percentCols: [],
      });
      XLSX.utils.book_append_sheet(wb, ws, 'Öğrenciler');
      XLSX.writeFile(wb, `Ogrenci_Listesi_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success(t('admin.studentExcelExported'));
    } catch {
      toast.error(t('admin.studentExcelError'));
    }
  };

  // Loading state
  if (isLoading && !students.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">{t('admin.studentListLoading')}</p>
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
            {t('admin.studentManagement')}
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm öğrencileri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Badge variant="primary" size="md">
            {totalCount} öğrenci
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
            onDelete={handleDelete}
            onEnrollCourses={handleEnrollCourses}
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
      {detailDrawerStudent && (
        <StudentDetailDrawer
          student={detailDrawerStudent}
          onClose={() => setDetailDrawerStudent(null)}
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
