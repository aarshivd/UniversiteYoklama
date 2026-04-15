'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE FACULTIES PAGE
// CRUD operations for faculties (AlfaAdmin) — Glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Building, Calendar } from 'lucide-react';
import { alfaAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ConfirmModal } from '@/components/organisms/Modal';
import { toast } from '@/components/molecules/Toast';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';

import FacultyTable from './components/FacultyTable';
import FacultyFilters from './components/FacultyFilters';
import CreateFacultyModal from './components/CreateFacultyModal';
import EditFacultyModal from './components/EditFacultyModal';
import AssignDeanModal from './components/AssignDeanModal';
import FacultyDetailDrawer from './components/FacultyDetailDrawer';

import { useManageFaculties } from './hooks/useManageFaculties';
import { defaultFilters, type FacultyFilters as FilterType } from './types';
import type { FacultyDetail } from '@/types/faculty.types';
import { getCurrentDateFnsLocale } from '@/utils/date';

export default function ManageFaculties() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const reducedMotion = usePrefersReducedMotion();
  const [filters, setFilters] = useState<FilterType>(defaultFilters);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<FacultyDetail | null>(null);
  const [viewingFaculty, setViewingFaculty] = useState<FacultyDetail | null>(null);
  const [deletingFaculty, setDeletingFaculty] = useState<FacultyDetail | null>(null);
  const [assigningDeanFaculty, setAssigningDeanFaculty] = useState<FacultyDetail | null>(null);

  const { faculties, promotableAdmins, stats, isLoading } = useManageFaculties({ filters });

  const containerVariants = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: reducedMotion ? 0 : 0.1 },
    },
  }), [reducedMotion]);

  const itemVariants = useMemo(() => ({
    hidden: { opacity: 0, y: reducedMotion ? 0 : 20 },
    visible: { opacity: 1, y: 0 },
  }), [reducedMotion]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => alfaAdminApi.deleteFaculty(id),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success(t('alfaAdmin.facultyMgmt.deleteSuccess'));
      setDeletingFaculty(null);
    },
    onError: (error: any) => {
  
      toast.error(error?.response?.data?.message || t('alfaAdmin.facultyMgmt.deleteError'));
    },
  });

  const handleView = (faculty: FacultyDetail) => setViewingFaculty(faculty);
  const handleEdit = (faculty: FacultyDetail) => {
   setViewingFaculty(null); setEditingFaculty(faculty); };
  const handleDelete = (faculty: FacultyDetail) => {
   setViewingFaculty(null); setDeletingFaculty(faculty); };
  const handleAssignDean = (faculty: FacultyDetail) => {
   setViewingFaculty(null); setAssigningDeanFaculty(faculty); };

  // Date
  const formattedDate = format(new Date(), 'd MMMM yyyy, EEEE', { locale: getCurrentDateFnsLocale() });

  if (isLoading && faculties.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.facultyMgmt.loadingFaculties')}</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Header Banner */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-15" aria-hidden="true">
            <div className="absolute top-0 right-0 w-64 h-64 bg-mtu-turquoise-500 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-mtu-gold-500 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Left: Title + subtitle */}
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                  <Building className="w-7 h-7 text-mtu-turquoise-400" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white">
                    {t('alfaAdmin.facultyMgmt.pageTitle')}
                  </h1>
                  <p className="text-mtu-gray-300 mt-1">
                    {t('alfaAdmin.facultyMgmt.subtitle', { total: stats.total, withDean: stats.withDean, withoutDean: stats.withoutDean })}
                  </p>
                </div>
              </div>

              {/* Right: Date pill + badge + create button */}
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
                className="flex flex-wrap items-center gap-3"
              >
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15">
                  <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
                  <span className="text-sm text-mtu-gray-200">{formattedDate}</span>
                </div>
                <Badge variant="primary" size="md">
                  {t('alfaAdmin.facultyMgmt.facultyBadge', { count: stats.total })}
                </Badge>
                <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                
                  {t('alfaAdmin.facultyMgmt.newFaculty')}
                </Button>
              </motion.div>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <FacultyFilters filters={filters} onChange={setFilters} />
      </motion.div>

      {/* Faculty Table */}
      <motion.div variants={itemVariants}>
        <FacultyTable faculties={faculties} isLoading={isLoading} onView={handleView} onEdit={handleEdit} onDelete={handleDelete} onAssignDean={handleAssignDean} />
      </motion.div>

      {/* Modals & Drawer */}
      <CreateFacultyModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} />
      <EditFacultyModal isOpen={!!editingFaculty} onClose={() => setEditingFaculty(null)} faculty={editingFaculty} />
      <FacultyDetailDrawer faculty={viewingFaculty} onClose={() => setViewingFaculty(null)} onEdit={handleEdit} onDelete={handleDelete} onAssignDean={handleAssignDean} />
      {assigningDeanFaculty && <AssignDeanModal faculty={assigningDeanFaculty} promotableAdmins={promotableAdmins} onClose={() => setAssigningDeanFaculty(null)} />}
      <ConfirmModal
        isOpen={!!deletingFaculty}
        onClose={() => setDeletingFaculty(null)}
        onConfirm={() => deleteMutation.mutate(deletingFaculty!.id)}
        title={t('alfaAdmin.facultyMgmt.deleteModalTitle')}
        description={t('alfaAdmin.facultyMgmt.deleteModalDesc', { name: deletingFaculty?.name || '' })}
        confirmText={t('alfaAdmin.facultyMgmt.deleteConfirm')}
        cancelText={t('common.cancel')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  );
}
