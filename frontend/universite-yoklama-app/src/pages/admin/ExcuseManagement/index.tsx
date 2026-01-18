'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmDialog } from '@/components/organisms/ConfirmDialog';
import { excusesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

// Components
import ExcuseStats from './components/ExcuseStats';
import ExcuseFilters from './components/ExcuseFilters';
import ExcuseTable from './components/ExcuseTable';
import ExcuseDetailModal from './components/ExcuseDetailModal';
import BulkActionsBar from './components/BulkActionsBar';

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

  // Selection state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Modal states
  const [selectedExcuse, setSelectedExcuse] = useState<Excuse | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject' | 'bulk-approve' | 'bulk-reject';
    excuse?: Excuse;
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

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (excuseId: number) =>
      excusesApi.review(excuseId, { isApproved: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-excuses'] });
      toast.success('Mazeret onaylandı');
      setSelectedExcuse(null);
      setConfirmAction(null);
    },
    onError: () => toast.error('Mazeret onaylanamadı'),
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: (excuseId: number) =>
      excusesApi.review(excuseId, { isApproved: false, adminResponse: 'Reddedildi' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-excuses'] });
      toast.success('Mazeret reddedildi');
      setSelectedExcuse(null);
      setConfirmAction(null);
    },
    onError: () => toast.error('Mazeret reddedilemedi'),
  });

  // Bulk approve mutation
  const bulkApproveMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map((id) => excusesApi.review(id, { isApproved: true })));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-excuses'] });
      toast.success(`${selectedIds.length} mazeret onaylandı`);
      setSelectedIds([]);
      setConfirmAction(null);
    },
    onError: () => toast.error('Toplu onaylama başarısız'),
  });

  // Bulk reject mutation
  const bulkRejectMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(
        ids.map((id) =>
          excusesApi.review(id, { isApproved: false, adminResponse: 'Toplu red' })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-excuses'] });
      toast.success(`${selectedIds.length} mazeret reddedildi`);
      setSelectedIds([]);
      setConfirmAction(null);
    },
    onError: () => toast.error('Toplu red başarısız'),
  });

  // Handlers
  const handleConfirm = () => {
    if (!confirmAction) return;

    switch (confirmAction.type) {
      case 'approve':
        if (confirmAction.excuse) {
          approveMutation.mutate(confirmAction.excuse.id);
        }
        break;
      case 'reject':
        if (confirmAction.excuse) {
          rejectMutation.mutate(confirmAction.excuse.id);
        }
        break;
      case 'bulk-approve':
        bulkApproveMutation.mutate(selectedIds);
        break;
      case 'bulk-reject':
        bulkRejectMutation.mutate(selectedIds);
        break;
    }
  };

  const isConfirmLoading =
    approveMutation.isPending ||
    rejectMutation.isPending ||
    bulkApproveMutation.isPending ||
    bulkRejectMutation.isPending;

  // Loading state
  if (isLoading && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Mazeretler yükleniyor...</p>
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
            <FileText className="w-7 h-7 text-mtu-turquoise-400" />
            Mazeret Yönetimi
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Öğrenci mazeret taleplerini yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          {summary.pendingCount > 0 && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {summary.pendingCount} bekleyen
            </Badge>
          )}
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
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <ExcuseStats summary={summary} />
      </motion.div>

      {/* Bulk Actions Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div variants={itemVariants}>
            <BulkActionsBar
              selectedCount={selectedIds.length}
              onClear={() => setSelectedIds([])}
              onApproveAll={() => setConfirmAction({ type: 'bulk-approve' })}
              onRejectAll={() => setConfirmAction({ type: 'bulk-reject' })}
              isLoading={isConfirmLoading}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <ExcuseFilters
            filters={filters}
            courses={courses}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="solid" padding="none" className="overflow-hidden">
          <ExcuseTable
            excuses={excuses}
            isLoading={isLoading}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onView={setSelectedExcuse}
            onApprove={(excuse) => setConfirmAction({ type: 'approve', excuse })}
            onReject={(excuse) => setConfirmAction({ type: 'reject', excuse })}
          />
        </GlassCard>
      </motion.div>

      {/* Detail Modal */}
      {selectedExcuse && (
        <ExcuseDetailModal
          excuse={selectedExcuse}
          onClose={() => setSelectedExcuse(null)}
          onApprove={() => setConfirmAction({ type: 'approve', excuse: selectedExcuse })}
          onReject={() => setConfirmAction({ type: 'reject', excuse: selectedExcuse })}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
        title={
          confirmAction?.type.includes('approve')
            ? 'Mazereti Onayla'
            : 'Mazereti Reddet'
        }
        message={
          confirmAction?.type.includes('bulk')
            ? `${selectedIds.length} mazereti ${
                confirmAction?.type.includes('approve') ? 'onaylamak' : 'reddetmek'
              } istediğinize emin misiniz?`
            : `Bu mazereti ${
                confirmAction?.type === 'approve' ? 'onaylamak' : 'reddetmek'
              } istediğinize emin misiniz?`
        }
        confirmText={confirmAction?.type.includes('approve') ? 'Onayla' : 'Reddet'}
        cancelText="İptal"
        variant={confirmAction?.type.includes('reject') ? 'danger' : 'default'}
        isLoading={isConfirmLoading}
      />
    </motion.div>
  );
}
