'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Smartphone, RefreshCw } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { devicesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import DeviceRequestStats from './components/DeviceRequestStats';
import RequestFilters from './components/RequestFilters';
import RequestTable from './components/RequestTable';
import RequestDetailModal from './components/RequestDetailModal';
import RejectReasonModal from './components/RejectReasonModal';

// Hook
import { useDeviceRequests } from './hooks/useDeviceRequests';

// Types
import type { DeviceChangeRequest, RequestFilters as FilterType } from './types';

export default function DeviceRequests() {
  const queryClient = useQueryClient();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  // Animation variants - respect reduced motion preference
  const containerVariants = useMemo(
    () => ({
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: { staggerChildren: reducedMotion ? 0 : 0.1 },
      },
    }),
    [reducedMotion]
  );

  const itemVariants = useMemo(
    () => ({
      hidden: { opacity: 0, y: reducedMotion ? 0 : 20 },
      visible: { opacity: 1, y: 0 },
    }),
    [reducedMotion]
  );

  // Filters state
  const [filters, setFilters] = useState<FilterType>({
    search: '',
    status: undefined,
    departmentId: undefined,
  });

  // Modal states
  const [selectedRequest, setSelectedRequest] = useState<DeviceChangeRequest | null>(null);
  const [rejectingRequest, setRejectingRequest] = useState<DeviceChangeRequest | null>(null);

  // Fetch data
  const {
    requests,
    stats,
    pendingCount,
    isLoading,
    refetch,
  } = useDeviceRequests(filters);

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (requestId: number) =>
      devicesApi.admin.approveRequest(requestId, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Talep onaylandı');
      setSelectedRequest(null);
    },
    onError: (error: unknown) => {
      handleApiError(error, { defaultMessage: 'Talep onaylanamadı' });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: ({
      requestId,
      reason,
      adminNotes,
    }: {
      requestId: number;
      reason: string;
      adminNotes?: string;
    }) => devicesApi.admin.rejectRequest(requestId, { reason, adminNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Talep reddedildi');
      setRejectingRequest(null);
      setSelectedRequest(null);
    },
    onError: (error: unknown) => {
      handleApiError(error, { defaultMessage: 'Talep reddedilemedi' });
    },
  });

  // Handlers
  const handleApprove = (request: DeviceChangeRequest) => {
    approveMutation.mutate(request.id);
  };

  const handleReject = (request: DeviceChangeRequest) => {
    setRejectingRequest(request);
  };

  const handleConfirmReject = (reason: string, adminNotes?: string) => {
    if (rejectingRequest) {
      rejectMutation.mutate({
        requestId: rejectingRequest.id,
        reason,
        adminNotes,
      });
    }
  };

  // Loading state
  if (isLoading && requests.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Talepler yükleniyor...</p>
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
              <Smartphone className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Cihaz Değişiklik Talepleri
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Öğrenci cihaz değişiklik taleplerini yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {pendingCount} bekleyen
            </Badge>
          )}
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <DeviceRequestStats stats={stats} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <RequestFilters
            filters={filters}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="strong" padding="none" className="overflow-hidden">
          <RequestTable
            requests={requests}
            isLoading={isLoading}
            onView={setSelectedRequest}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        </GlassCard>
      </motion.div>

      {/* Detail Modal */}
      {selectedRequest && (
        <RequestDetailModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={() => handleApprove(selectedRequest)}
          onReject={() => handleReject(selectedRequest)}
        />
      )}

      {/* Reject Reason Modal */}
      {rejectingRequest && (
        <RejectReasonModal
          request={rejectingRequest}
          isOpen={!!rejectingRequest}
          isLoading={rejectMutation.isPending}
          onClose={() => setRejectingRequest(null)}
          onConfirm={handleConfirmReject}
        />
      )}
    </motion.div>
  );
}
