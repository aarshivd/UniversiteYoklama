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

import DeviceManagementStats from './components/DeviceManagementStats';
import DeviceFilters from './components/DeviceFilters';
import DeviceTable from './components/DeviceTable';
import StudentDeviceDetailModal from './components/StudentDeviceDetailModal';
import ResetCredentialModal from './components/ResetCredentialModal';
import DeactivateDeviceModal from './components/DeactivateDeviceModal';
import DevicePickerModal from './components/DevicePickerModal';

import { useDeviceManagement } from './hooks/useDeviceManagement';

import type { DeviceManagementFilters, StudentDeviceGroup, StudentDeviceItem } from './types';

export default function DeviceManagement() {
  const queryClient = useQueryClient();
  const reducedMotion = usePrefersReducedMotion();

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

  const [filters, setFilters] = useState<DeviceManagementFilters>({
    search: '',
    hasDevice: undefined,
    departmentId: undefined,
    page: 1,
    pageSize: 20,
  });

  const [selectedStudent, setSelectedStudent] = useState<StudentDeviceGroup | null>(null);
  const [resettingStudent, setResettingStudent] = useState<StudentDeviceGroup | null>(null);
  const [pickingForStudent, setPickingForStudent] = useState<StudentDeviceGroup | null>(null);
  const [deactivating, setDeactivating] = useState<{ student: StudentDeviceGroup; device: StudentDeviceItem } | null>(null);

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

  const resetMutation = useMutation({
    mutationFn: async ({ studentId, devices }: { studentId: number; devices: StudentDeviceItem[] }) => {
      const reason = 'Admin tarafından çoklu sıfırlama';
      // T+4.11: Failed device tracking — partial failure'da hangi cihaz başarısız olduğunu raporla.
      const results = await Promise.allSettled(
        devices.map(async (d) => {
          await devicesApi.admin.deactivateDevice(studentId, d.credentialId, {
            reason,
            source: d.source,
          });
          return d;
        }),
      );
      const succeededDevices: StudentDeviceItem[] = [];
      const failedDevices: StudentDeviceItem[] = [];
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') {
          succeededDevices.push(r.value);
        } else {
          failedDevices.push(devices[idx]!);
        }
      });
      return {
        succeededDevices,
        failedDevices,
        total: results.length,
      };
    },
    onSuccess: ({ succeededDevices, failedDevices, total }) => {
      queryClient.invalidateQueries({ queryKey: ['device-management-students'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      const succeeded = succeededDevices.length;
      const failed = failedDevices.length;
      if (failed === 0) {
        toast.success(`${succeeded} cihaz başarıyla sıfırlandı.`);
      } else if (succeeded > 0) {
        const failedNames = failedDevices.map((d) => d.deviceName ?? 'Adsız cihaz').join(', ');
        toast.error(
          `${succeeded}/${total} cihaz sıfırlandı — başarısız: ${failedNames}`,
          undefined,
          8000,
        );
      } else {
        const failedNames = failedDevices.map((d) => d.deviceName ?? 'Adsız cihaz').join(', ');
        toast.error(`Hiçbir cihaz sıfırlanamadı (${failedNames}).`, undefined, 8000);
      }
      setResettingStudent(null);
      setSelectedStudent(null);
    },
    onError: (error: unknown) => {
      handleApiError(error, { defaultMessage: 'Cihazlar sıfırlanamadı' });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: ({ studentId, deviceId, source }: { studentId: number; deviceId: number; source: 'webauthn' | 'student_device' }) =>
      devicesApi.admin.deactivateDevice(studentId, deviceId, {
        reason: 'Admin tarafından deaktive edildi',
        source,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-management-students'] });
      queryClient.invalidateQueries({ queryKey: ['device-stats'] });
      toast.success('Cihaz başarıyla deaktive edildi');
      setDeactivating(null);
    },
    onError: (error: unknown) => {
      handleApiError(error, { defaultMessage: 'Cihaz deaktive edilemedi' });
    },
  });

  const handleResetConfirm = (selected: StudentDeviceItem[]) => {
    if (resettingStudent && selected.length > 0) {
      resetMutation.mutate({ studentId: resettingStudent.userId, devices: selected });
    }
  };

  const handleDeactivateConfirm = () => {
    if (deactivating) {
      deactivateMutation.mutate({
        studentId: deactivating.student.userId,
        deviceId: deactivating.device.credentialId,
        source: deactivating.device.source,
      });
    }
  };

  const handleRowDeactivate = (student: StudentDeviceGroup) => {
    if (student.devices.length === 1) {
      setDeactivating({ student, device: student.devices[0]! });
    } else if (student.devices.length > 1) {
      setPickingForStudent(student);
    }
  };

  const handlePickerSelect = (device: StudentDeviceItem) => {
    if (pickingForStudent) {
      setDeactivating({ student: pickingForStudent, device });
      setPickingForStudent(null);
    }
  };

  const handleDetailDeactivate = (device: StudentDeviceItem) => {
    if (selectedStudent) {
      setDeactivating({ student: selectedStudent, device });
    }
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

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
      {}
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

      {}
      <motion.div variants={itemVariants}>
        <DeviceManagementStats stats={stats} totalStudents={totalCount} />
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <DeviceFilters filters={filters} onChange={setFilters} onRefresh={handleRefresh} isRefreshing={isRefreshing} />
        </GlassCard>
      </motion.div>

      {}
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
            onDeactivateDevice={handleRowDeactivate}
          />
        </GlassCard>
      </motion.div>

      {}
      {selectedStudent && (
        <StudentDeviceDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onReset={() => setResettingStudent(selectedStudent)}
          onDeactivateDevice={handleDetailDeactivate}
        />
      )}

      {}
      {pickingForStudent && (
        <DevicePickerModal
          student={pickingForStudent}
          isOpen={!!pickingForStudent}
          onClose={() => setPickingForStudent(null)}
          onPick={handlePickerSelect}
        />
      )}

      {}
      {resettingStudent && (
        <ResetCredentialModal
          student={resettingStudent}
          isOpen={!!resettingStudent}
          isLoading={resetMutation.isPending}
          onClose={() => setResettingStudent(null)}
          onConfirm={handleResetConfirm}
        />
      )}

      {}
      {deactivating && (
        <DeactivateDeviceModal
          student={deactivating.student}
          device={deactivating.device}
          isOpen={!!deactivating}
          isLoading={deactivateMutation.isPending}
          onClose={() => setDeactivating(null)}
          onConfirm={handleDeactivateConfirm}
        />
      )}
    </motion.div>
  );
}

