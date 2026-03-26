'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { classroomsApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import ClassroomTable from './components/ClassroomTable';
import ClassroomForm from './components/ClassroomForm';
import ClassroomDetailModal from './components/ClassroomDetailModal';

// Hook
import { useManageClassrooms } from './hooks/useManageClassrooms';

// Types
import type { Classroom, ClassroomFilters } from './types';
import { STATUS_OPTIONS } from './types';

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

export default function ManageClassrooms() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState<ClassroomFilters>({
    search: '',
    buildingName: undefined,
    isActive: undefined,
  });

  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);
  const [detailClassroom, setDetailClassroom] = useState<Classroom | null>(null);
  const [deletingClassroom, setDeletingClassroom] = useState<Classroom | null>(null);

  // Fetch data
  const {
    classrooms,
    buildingNames,
    isLoading,
    error,
    refetch,
  } = useManageClassrooms(filters);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => classroomsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-classrooms'] });
      toast.success('Derslik başarıyla silindi');
      setDeletingClassroom(null);
      setDetailClassroom(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Derslik silinemedi');
    },
  });

  // Handlers
  const handleEdit = (classroom: Classroom) => {
    setEditingClassroom(classroom);
    setShowFormModal(true);
    setDetailClassroom(null);
  };

  const handleDelete = (classroom: Classroom) => {
    setDeletingClassroom(classroom);
  };

  const handleViewDetails = (classroom: Classroom) => {
    setDetailClassroom(classroom);
  };

  const handleCloseForm = () => {
    setShowFormModal(false);
    setEditingClassroom(null);
  };

  const handleStatusChange = (value: string | number) => {
    const strValue = typeof value === 'number' ? value.toString() : value;
    let isActive: boolean | undefined;
    if (strValue === 'active') isActive = true;
    else if (strValue === 'inactive') isActive = false;
    else isActive = undefined;

    setFilters({ ...filters, isActive });
  };

  const hasFilters = filters.buildingName || filters.isActive !== undefined;

  const clearFilters = () => {
    setFilters({
      search: filters.search,
      buildingName: undefined,
      isActive: undefined,
    });
  };

  // Building name options
  const buildingOptions = [
    { value: '', label: 'Tüm Binalar' },
    ...buildingNames.map((b) => ({ value: b, label: b })),
  ];

  const statusValue = filters.isActive === true
    ? 'active'
    : filters.isActive === false
      ? 'inactive'
      : 'all';

  // Loading state
  if (isLoading && !classrooms.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Derslikler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !classrooms.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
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
              <Building2 className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Derslik Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Sistemde kayıtlı tüm derslikleri yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="primary" size="md">
            {classrooms.length} derslik
          </Badge>
          <Button
            variant="primary"
            onClick={() => setShowFormModal(true)}
          >
            Yeni Derslik
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" shadow="sm" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
                <Input
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  placeholder={t('admin.searchClassroom')}
                  className="pl-10"
                />
              </div>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
                >
                  Filtreleri Temizle
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Building Filter */}
              <div>
                <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('admin.building')}</label>
                <Select
                  value={filters.buildingName || ''}
                  onChange={(val) => {
                    const strValue = typeof val === 'number' ? val.toString() : val;
                    setFilters({ ...filters, buildingName: strValue || undefined });
                  }}
                  options={buildingOptions}
                />
              </div>

              {/* Status Filter */}
              <div>
                <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('common.status')}</label>
                <Select
                  value={statusValue}
                  onChange={handleStatusChange}
                  options={STATUS_OPTIONS}
                />
              </div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="colored" padding="none" className="overflow-hidden">
          <ClassroomTable
            classrooms={classrooms}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onViewDetails={handleViewDetails}
          />
        </GlassCard>
      </motion.div>

      {/* Form Modal */}
      <ClassroomForm
        classroom={editingClassroom}
        isOpen={showFormModal}
        onClose={handleCloseForm}
        onSuccess={() => {
          handleCloseForm();
          refetch();
        }}
      />

      {/* Detail Modal */}
      {detailClassroom && (
        <ClassroomDetailModal
          classroom={detailClassroom}
          onClose={() => setDetailClassroom(null)}
          onEdit={() => handleEdit(detailClassroom)}
          onDelete={() => handleDelete(detailClassroom)}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!deletingClassroom}
        onClose={() => setDeletingClassroom(null)}
        onConfirm={() => {
          if (deletingClassroom) {
            deleteMutation.mutate(deletingClassroom.id);
          }
        }}
        title="Dersliği Sil"
        description={`"${deletingClassroom?.name}" dersliğini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
