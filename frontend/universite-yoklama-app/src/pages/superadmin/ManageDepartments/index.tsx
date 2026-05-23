'use client';



import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, RefreshCw, AlertTriangle } from 'lucide-react';
import { superAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ConfirmModal } from '@/components/organisms/Modal';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { useTranslation } from '@/hooks/useTranslation';

import DepartmentTable from './components/DepartmentTable';
import DepartmentFilters from './components/DepartmentFilters';
import CreateDepartmentModal from './components/CreateDepartmentModal';
import EditDepartmentModal from './components/EditDepartmentModal';
import DepartmentDetailDrawer from './components/DepartmentDetailDrawer';

import { useManageDepartments } from './hooks/useManageDepartments';
import { defaultFilters, type DepartmentFilters as FilterType } from './types';
import type { Department } from '@/types/faculty.types';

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

export default function ManageDepartments() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [viewingDepartment, setViewingDepartment] = useState<Department | null>(null);
  const [deletingDepartment, setDeletingDepartment] = useState<Department | null>(null);

  const { departments, stats, isLoading, error, refetch } = useManageDepartments({
    filters,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => superAdminApi.deleteDepartment(id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      toast.success(t('superAdmin.departmentMgmt.deleteSuccess'));
      setDeletingDepartment(null);
    },
    onError: (error) => {

      handleApiError(error, { defaultMessage: t('superAdmin.departmentMgmt.deleteError') });
    },
  });

  const handleView = (department: Department) => {

    setViewingDepartment(department);
  };

  const handleEdit = (department: Department) => {

    setViewingDepartment(null);
    setEditingDepartment(department);
  };

  const handleDelete = (department: Department) => {

    setViewingDepartment(null);
    setDeletingDepartment(department);
  };

  const handleConfirmDelete = () => {

    if (deletingDepartment) {
      deleteMutation.mutate(deletingDepartment.id);
    }
  };

  if (isLoading && departments.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('superAdmin.departmentMgmt.loadingDepartments')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              {t('superAdmin.departmentMgmt.loadError')}
            </h3>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
              {t('superAdmin.departmentMgmt.loadErrorDesc')}
            </p>
            <Button onClick={() => refetch()} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              {t('superAdmin.departmentMgmt.retry')}
            </Button>
          </div>
        </GlassCard>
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
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <Building2 className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-white">{t('superAdmin.departmentMgmt.pageTitle')}</h1>
                  <Badge variant="primary">{t('superAdmin.departmentMgmt.departmentBadge', { count: stats.total })}</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  {t('superAdmin.departmentMgmt.subtitle', { total: stats.total, active: stats.active })}
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={() => setShowCreateModal(true)}
            >

              {t('superAdmin.departmentMgmt.addDepartment')}
            </Button>
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <DepartmentFilters filters={filters} onChange={setFilters} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <DepartmentTable
          departments={departments}
          isLoading={isLoading}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </motion.div>

      {}
      <CreateDepartmentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => refetch()}
      />

      {}
      <EditDepartmentModal
        isOpen={!!editingDepartment}
        onClose={() => setEditingDepartment(null)}
        department={editingDepartment}
        onSuccess={() => refetch()}
      />

      {}
      <DepartmentDetailDrawer
        department={viewingDepartment}
        onClose={() => setViewingDepartment(null)}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {}
      <ConfirmModal
        isOpen={!!deletingDepartment}
        onClose={() => setDeletingDepartment(null)}
        onConfirm={handleConfirmDelete}
        title={t('superAdmin.departmentMgmt.deleteModalTitle')}
        description={t('superAdmin.departmentMgmt.deleteModalDesc', { name: deletingDepartment?.name ?? '' })}
        confirmText={t('superAdmin.departmentMgmt.deleteConfirm')}
        cancelText={t('superAdmin.departmentMgmt.cancel')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
