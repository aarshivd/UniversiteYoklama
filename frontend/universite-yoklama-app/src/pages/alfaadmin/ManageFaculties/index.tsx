'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE FACULTIES PAGE
// CRUD operations for faculties (AlfaAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building, Plus, RefreshCw } from 'lucide-react';
import { alfaAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { toast } from '@/components/molecules/Toast';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

import FacultyTable from './components/FacultyTable';
import FacultyFilters from './components/FacultyFilters';
import CreateFacultyModal from './components/CreateFacultyModal';
import EditFacultyModal from './components/EditFacultyModal';
import AssignDeanModal from './components/AssignDeanModal';
import FacultyDetailDrawer from './components/FacultyDetailDrawer';

import { useManageFaculties } from './hooks/useManageFaculties';
import { defaultFilters, type FacultyFilters as FilterType } from './types';
import type { FacultyDetail } from '@/types/faculty.types';

export default function ManageFaculties() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<FilterType>(defaultFilters);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<FacultyDetail | null>(null);
  const [viewingFaculty, setViewingFaculty] = useState<FacultyDetail | null>(null);
  const [deletingFaculty, setDeletingFaculty] = useState<FacultyDetail | null>(null);
  const [assigningDeanFaculty, setAssigningDeanFaculty] = useState<FacultyDetail | null>(null);

  const { faculties, promotableAdmins, stats, isLoading, refetch } = useManageFaculties({ filters });

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => alfaAdminApi.deleteFaculty(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success('Fakülte başarıyla silindi');
      setDeletingFaculty(null);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Fakülte silinemedi');
    },
  });

  const handleView = (faculty: FacultyDetail) => setViewingFaculty(faculty);
  const handleEdit = (faculty: FacultyDetail) => { setViewingFaculty(null); setEditingFaculty(faculty); };
  const handleDelete = (faculty: FacultyDetail) => { setViewingFaculty(null); setDeletingFaculty(faculty); };
  const handleAssignDean = (faculty: FacultyDetail) => { setViewingFaculty(null); setAssigningDeanFaculty(faculty); };

  if (isLoading && faculties.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Fakülteler yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Building className="w-7 h-7 text-mtu-turquoise-400" />
            Fakülte Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            {stats.total} fakülte • {stats.withDean} dekanlı • {stats.withoutDean} boş
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => refetch()} disabled={isLoading} className="border-white/20 text-white hover:bg-white/10">
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
          <Button variant="primary" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Yeni Fakülte
          </Button>
        </div>
      </motion.div>

      <motion.div variants={itemVariants}>
        <FacultyFilters filters={filters} onChange={setFilters} />
      </motion.div>

      <motion.div variants={itemVariants}>
        <FacultyTable faculties={faculties} isLoading={isLoading} onView={handleView} onEdit={handleEdit} onDelete={handleDelete} onAssignDean={handleAssignDean} />
      </motion.div>

      <CreateFacultyModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => refetch()} />
      <EditFacultyModal isOpen={!!editingFaculty} onClose={() => setEditingFaculty(null)} faculty={editingFaculty} onSuccess={() => refetch()} />
      <FacultyDetailDrawer faculty={viewingFaculty} onClose={() => setViewingFaculty(null)} onEdit={handleEdit} onDelete={handleDelete} onAssignDean={handleAssignDean} />
      {assigningDeanFaculty && <AssignDeanModal faculty={assigningDeanFaculty} promotableAdmins={promotableAdmins} onClose={() => setAssigningDeanFaculty(null)} onSuccess={() => refetch()} />}
      <ConfirmModal
        isOpen={!!deletingFaculty}
        onClose={() => setDeletingFaculty(null)}
        onConfirm={() => deleteMutation.mutate(deletingFaculty!.id)}
        title="Fakülteyi Sil"
        description={`"${deletingFaculty?.name}" fakültesini silmek istediğinize emin misiniz?`}
        confirmText="Sil"
        cancelText="İptal"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
