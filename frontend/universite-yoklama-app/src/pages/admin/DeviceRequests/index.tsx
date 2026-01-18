'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { devicesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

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

export default function DeviceRequests() {
  const queryClient = useQueryClient();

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
    error,
    refetch,
  } = useDeviceRequests(filters);

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (requestId: number) =>
      devicesApi.approveRequest(requestId, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Talep onaylandı');
      setSelectedRequest(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Talep onaylanamadı');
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
    }) => devicesApi.rejectRequest(requestId, { reason, adminNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-requests'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Talep reddedildi');
      setRejectingRequest(null);
      setSelectedRequest(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Talep reddedilemedi');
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
          <p className="text-mtu-gray-400">Talepler yükleniyor...</p>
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
            <Smartphone className="w-7 h-7 text-mtu-turquoise-400" />
            Cihaz Değişiklik Talepleri
          </h1>
          <p className="text-mtu-gray-400 mt-1">
            Öğrenci cihaz değişiklik taleplerini yönetin
          </p>
        </div>
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <Badge variant="warning" size="md" className="animate-pulse">
              {pendingCount} bekleyen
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
        <DeviceRequestStats stats={stats} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md">
          <RequestFilters
            filters={filters}
            onChange={setFilters}
          />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="solid" padding="none" className="overflow-hidden">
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
