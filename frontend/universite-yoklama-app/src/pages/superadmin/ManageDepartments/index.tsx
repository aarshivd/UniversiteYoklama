'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE DEPARTMENTS PAGE
// CRUD operations for departments (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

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

// Components
import DepartmentTable from './components/DepartmentTable';
import DepartmentFilters from './components/DepartmentFilters';
import CreateDepartmentModal from './components/CreateDepartmentModal';
import EditDepartmentModal from './components/EditDepartmentModal';
import DepartmentDetailDrawer from './components/DepartmentDetailDrawer';

// Hook & Types
import { useManageDepartments } from './hooks/useManageDepartments';
import { defaultFilters, type DepartmentFilters as FilterType } from './types';
import type { Department } from '@/types/faculty.types';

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

export default function ManageDepartments() {
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState<FilterType>(defaultFilters);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [viewingDepartment, setViewingDepartment] = useState<Department | null>(null);
  const [deletingDepartment, setDeletingDepartment] = useState<Department | null>(null);

  // Fetch data
  const { departments, stats, isLoading, error, refetch } = useManageDepartments({
    filters,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => superAdminApi.deleteDepartment(id),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      toast.success('Bölüm başarıyla silindi');
      setDeletingDepartment(null);
    },
    onError: (error) => {
  
      handleApiError(error, { defaultMessage: 'Bölüm silinemedi' });
    },
  });

  // Handlers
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

  // Loading state
  if (isLoading && departments.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">Bölümler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <GlassCard variant="light" padding="lg" className="max-w-md">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
              Veriler Yüklenemedi
            </h3>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
              Bölümler yüklenirken bir hata oluştu. Lütfen tekrar deneyin.
            </p>
            <Button onClick={() => refetch()} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Yeniden Dene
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
      {/* Header */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <Building2 className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-white">Bölüm Yönetimi</h1>
                  <Badge variant="primary">{stats.total} bölüm</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300 mt-1">
                  {stats.total} bölüm • {stats.active} aktif
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={() => setShowCreateModal(true)}
            >

              Bölüm Ekle
            </Button>
          </div>
        </GlassCard>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <DepartmentFilters filters={filters} onChange={setFilters} />
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <DepartmentTable
          departments={departments}
          isLoading={isLoading}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </motion.div>

      {/* Create Modal */}
      <CreateDepartmentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => refetch()}
      />

      {/* Edit Modal */}
      <EditDepartmentModal
        isOpen={!!editingDepartment}
        onClose={() => setEditingDepartment(null)}
        department={editingDepartment}
        onSuccess={() => refetch()}
      />

      {/* Detail Drawer */}
      <DepartmentDetailDrawer
        department={viewingDepartment}
        onClose={() => setViewingDepartment(null)}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingDepartment}
        onClose={() => setDeletingDepartment(null)}
        onConfirm={handleConfirmDelete}
        title="Bölümü Sil"
        description={`"${deletingDepartment?.name}" bölümünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
