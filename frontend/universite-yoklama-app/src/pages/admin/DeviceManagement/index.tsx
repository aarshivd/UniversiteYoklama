'use client';


import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import { devicesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import DeviceManagementStats from './components/DeviceManagementStats';
import DeviceFilters from './components/DeviceFilters';
import DeviceTable from './components/DeviceTable';
import StudentDeviceDetailModal from './components/StudentDeviceDetailModal';
import ResetCredentialModal from './components/ResetCredentialModal';
import DeactivateDeviceModal from './components/DeactivateDeviceModal';

// Hook
import { useDeviceManagement } from './hooks/useDeviceManagement';

// Types
import type { DeviceManagementFilters, StudentDeviceOverview } from './types';

export default function DeviceManagement() {
  const queryClient = useQueryClient();
  const reducedMotion = usePrefersReducedMotion();

  // Animation variants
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
  const [filters, setFilters] = useState<DeviceManagementFilters>({
    search: '',
    hasDevice: undefined,
    departmentId: undefined,
    page: 1,
    pageSize: 20,
  });

  // Modal states
  const [selectedStudent, setSelectedStudent] = useState<StudentDeviceOverview | null>(null);
  const [resettingStudent, setResettingStudent] = useState<StudentDeviceOverview | null>(null);
  const [deactivatingStudent, setDeactivatingStudent] = useState<StudentDeviceOverview | null>(null);

  // Fetch data
  const {
    students,
    totalCount,
    currentPage,
    pageSize,
    stats,
    isLoading,
    refetch,
  } = useDeviceManagement(filters);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
  
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  // Reset credential mutation
  const resetMutation = useMutation({
    mutationFn: (studentId: number) =>
      devicesApi.admin.resetCredential(studentId, 'Admin tarafından sıfırlandı'),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['device-management-students'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Credential başarıyla sıfırlandı');
      setResettingStudent(null);
      setSelectedStudent(null);
    },
    onError: (error: unknown) => {
  
      handleApiError(error, { defaultMessage: 'Credential sıfırlanamadı' });
    },
  });

  // Deactivate device mutation
  const deactivateMutation = useMutation({
    mutationFn: ({ studentId, deviceId }: { studentId: number; deviceId: number }) =>
      devicesApi.admin.deactivateDevice(studentId, deviceId, { reason: 'Admin tarafından deaktive edildi' }),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['device-management-students'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Cihaz başarıyla deaktive edildi');
      setDeactivatingStudent(null);
      setSelectedStudent(null);
    },
    onError: (error: unknown) => {
  
      handleApiError(error, { defaultMessage: 'Cihaz deaktive edilemedi' });
    },
  });

  // Handlers
  const handleResetConfirm = () => {
  
    if (resettingStudent) {
      resetMutation.mutate(resettingStudent.userId);
    }
  };

  const handleDeactivateConfirm = () => {
  
    if (deactivatingStudent?.credentialId) {
      deactivateMutation.mutate({
        studentId: deactivatingStudent.userId,
        deviceId: deactivatingStudent.credentialId,
      });
    }
  };

  const handlePageChange = (page: number) => {
  
    setFilters((prev) => ({ ...prev, page }));
  };

  // Loading state
  if (isLoading && students.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Cihaz verileri yükleniyor...</p>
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
              <Shield className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Cihaz Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Öğrenci cihaz kayıtlarını görüntüleyin ve yönetin
          </p>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <DeviceManagementStats stats={stats} totalStudents={totalCount} />
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <DeviceFilters filters={filters} onChange={setFilters} onRefresh={handleRefresh} isRefreshing={isRefreshing} />
        </GlassCard>
      </motion.div>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="strong" padding="none" className="overflow-hidden">
          <DeviceTable
            students={students}
            isLoading={isLoading}
            totalCount={totalCount}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onViewDetail={setSelectedStudent}
            onResetCredential={setResettingStudent}
            onDeactivateDevice={setDeactivatingStudent}
          />
        </GlassCard>
      </motion.div>

      {/* Detail Modal */}
      {selectedStudent && (
        <StudentDeviceDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onReset={() => {
  
            setResettingStudent(selectedStudent);
          }}
          onDeactivate={() => {
  
            setDeactivatingStudent(selectedStudent);
          }}
        />
      )}

      {/* Reset Credential Modal */}
      {resettingStudent && (
        <ResetCredentialModal
          student={resettingStudent}
          isOpen={!!resettingStudent}
          isLoading={resetMutation.isPending}
          onClose={() => setResettingStudent(null)}
          onConfirm={handleResetConfirm}
        />
      )}

      {/* Deactivate Device Modal */}
      {deactivatingStudent && (
        <DeactivateDeviceModal
          student={deactivatingStudent}
          isOpen={!!deactivatingStudent}
          isLoading={deactivateMutation.isPending}
          onClose={() => setDeactivatingStudent(null)}
          onConfirm={handleDeactivateConfirm}
        />
      )}
    </motion.div>
  );
}
