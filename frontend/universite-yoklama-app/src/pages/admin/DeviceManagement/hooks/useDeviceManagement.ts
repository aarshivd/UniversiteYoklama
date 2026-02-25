import { useQuery } from '@tanstack/react-query';
import { devicesApi } from '@/services/api';
import type { DeviceManagementFilters } from '../types';

export function useDeviceManagement(filters: DeviceManagementFilters) {
  const { search, hasDevice, departmentId, page, pageSize } = filters;

  // Öğrenci cihaz listesi
  const {
    data: overviewData,
    isLoading: loadingOverview,
    refetch,
  } = useQuery({
    queryKey: ['device-management-students', { search, hasDevice, departmentId, page, pageSize }],
    queryFn: () =>
      devicesApi.admin.getStudentsOverview({
        search: search || undefined,
        hasDevice,
        departmentId,
        page,
        pageSize,
      }),
    staleTime: 30000,
  });

  // Cihaz istatistikleri
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['device-stats'],
    queryFn: () => devicesApi.admin.getStats(),
    staleTime: 60000,
  });

  return {
    students: overviewData?.students || [],
    totalCount: overviewData?.totalCount || 0,
    currentPage: overviewData?.page || 1,
    pageSize: overviewData?.pageSize || 20,
    stats,
    isLoading: loadingOverview || loadingStats,
    refetch,
  };
}
