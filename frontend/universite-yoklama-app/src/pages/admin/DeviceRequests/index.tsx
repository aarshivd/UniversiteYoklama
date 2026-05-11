'use client';


import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Smartphone } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { devicesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';

import DeviceRequestStats from './components/DeviceRequestStats';
import RequestFilters from './components/RequestFilters';
import RequestTable from './components/RequestTable';
import RequestDetailModal from './components/RequestDetailModal';
import RejectReasonModal from './components/RejectReasonModal';

import { useDeviceRequests } from './hooks/useDeviceRequests';

import type { DeviceChangeRequest, RequestFilters as FilterType } from './types';

export default function DeviceRequests() {
  const queryClient = useQueryClient();

  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();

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

  const [filters, setFilters] = useState<FilterType>({
    search: '',
    status: undefined,
    departmentId: undefined,
  });

  const [selectedRequest, setSelectedRequest] = useState<DeviceChangeRequest | null>(null);
  const [rejectingRequest, setRejectingRequest] = useState<DeviceChangeRequest | null>(null);

  const {
    requests,
    stats,
    pendingCount,
    isLoading,
  } = useDeviceRequests(filters);

  const approveMutation = useMutation({
    mutationFn: (requestId: number) =>
      devicesApi.admin.approveRequest(requestId, {}),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success(t('admin.requestApproved'));
      setSelectedRequest(null);
    },
    onError: (error: unknown) => {
  
      handleApiError(error, { defaultMessage: t('admin.approveFailed') });
    },
  });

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
      toast.success(t('admin.requestRejected'));
      setRejectingRequest(null);
      setSelectedRequest(null);
    },
    onError: (error: unknown) => {
  
      handleApiError(error, { defaultMessage: t('admin.rejectFailed') });
    },
  });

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

  if (isLoading && requests.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.loadingRequests')}</p>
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
      {}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
              <Smartphone className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            {t('admin.deviceChangeRequests')}
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {t('admin.manageDeviceRequests')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {t('admin.pendingRequestsCount', { count: pendingCount })}
            </Badge>
          )}
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <DeviceRequestStats stats={stats} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <RequestFilters
            filters={filters}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {}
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

      {}
      {selectedRequest && (
        <RequestDetailModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApprove={() => handleApprove(selectedRequest)}
          onReject={() => handleReject(selectedRequest)}
        />
      )}

      {}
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

