'use client';


import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { excusesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import ExcuseStats from './components/ExcuseStats';
import ExcuseFilters from './components/ExcuseFilters';
import ExcuseTable from './components/ExcuseTable';
import ExcuseDetailModal from './components/ExcuseDetailModal';
import RejectReasonModal from './components/RejectReasonModal';

// Hook
import { useExcuseManagement } from './hooks/useExcuseManagement';

// Types
import type { Excuse, ExcuseFilters as FilterType } from './types';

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

export default function ExcuseManagement() {
  const queryClient = useQueryClient();

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
    status: undefined,
    courseId: undefined,
    startDate: undefined,
    endDate: undefined,
  });

  // Modal states
  const [selectedExcuse, setSelectedExcuse] = useState<Excuse | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve';
    excuse: Excuse;
  } | null>(null);
  const [rejectReasonModal, setRejectReasonModal] = useState<{
    excuse: Excuse;
  } | null>(null);

  // Fetch data
  const {
    excuses,
    courses,
    summary,
    isLoading,
    error,
    refetch,
  } = useExcuseManagement(filters);

  // Shared invalidation: mazeret sonrası tüm ilgili cache'leri temizle
  const invalidateExcuseRelatedQueries = () => {
  
    queryClient.invalidateQueries({ queryKey: ['admin-excuses'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    queryClient.invalidateQueries({ queryKey: ['absence-limits'] });
  };

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (excuseId: number) =>
      excusesApi.review(excuseId, { isApproved: true }),
    onSuccess: () => {
  
      invalidateExcuseRelatedQueries();
      toast.success('Mazeret onaylandı');
      setSelectedExcuse(null);
      setConfirmAction(null);
    },
    onError: () => toast.error('Mazeret onaylanamadı'),
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({ excuseId, reason }: { excuseId: number; reason: string }) =>
      excusesApi.review(excuseId, { isApproved: false, adminResponse: reason }),
    onSuccess: () => {
  
      invalidateExcuseRelatedQueries();
      toast.success('Mazeret reddedildi');
      setSelectedExcuse(null);
      setRejectReasonModal(null);
    },
    onError: () => toast.error('Mazeret reddedilemedi'),
  });

  // Handlers
  const handleConfirm = () => {
  
    if (confirmAction) {
      approveMutation.mutate(confirmAction.excuse.id);
    }
  };

  const handleRejectClick = (excuse: Excuse) => {
  
    setRejectReasonModal({ excuse });
  };

  const handleRejectConfirm = (reason: string) => {
  
    if (rejectReasonModal?.excuse) {
      rejectMutation.mutate({ excuseId: rejectReasonModal.excuse.id, reason });
    }
  };

  const isConfirmLoading = approveMutation.isPending || rejectMutation.isPending;

  // Loading state
  if (isLoading && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Mazeretler yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <FileText className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Bir Hata Oluştu</h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">Mazeretler yüklenirken bir sorun oluştu.</p>
          <Button variant="turquoise" onClick={() => refetch()}>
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
              <FileText className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Mazeret Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Öğrenci mazeret taleplerini yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          {summary.pendingCount > 0 && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {summary.pendingCount} bekleyen
            </Badge>
          )}
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <ExcuseStats summary={summary} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <ExcuseFilters
            filters={filters}
            courses={courses}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="strong" padding="none" className="overflow-hidden">
          <ExcuseTable
            excuses={excuses}
            isLoading={isLoading}
            onView={setSelectedExcuse}
            onApprove={(excuse) => setConfirmAction({ type: 'approve', excuse })}
            onReject={handleRejectClick}
          />
        </GlassCard>
      </motion.div>

      {/* Detail Modal */}
      {selectedExcuse && (
        <ExcuseDetailModal
          excuse={selectedExcuse}
          onClose={() => setSelectedExcuse(null)}
          onApprove={() => setConfirmAction({ type: 'approve', excuse: selectedExcuse })}
          onReject={() => handleRejectClick(selectedExcuse)}
        />
      )}

      {/* Reject Reason Modal */}
      {rejectReasonModal && (
        <RejectReasonModal
          isOpen={true}
          isBulk={false}
          selectedCount={1}
          onClose={() => setRejectReasonModal(null)}
          onConfirm={handleRejectConfirm}
          isLoading={rejectMutation.isPending}
        />
      )}

      {/* Confirm Dialog - Approve */}
      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
        title="Mazereti Onayla"
        description="Bu mazereti onaylamak istediğinize emin misiniz?"
        confirmText="Onayla"
        cancelText="İptal"
        variant="info"
        isLoading={isConfirmLoading}
      />
    </motion.div>
  );
}
