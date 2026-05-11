import { useQuery } from '@tanstack/react-query';
import { devicesApi } from '@/services/api';
import { useTranslation } from '@/hooks/useTranslation';
import type { RequestFilters, DeviceChangeRequest } from '../types';

export function useDeviceRequests(filters: RequestFilters = { search: '' }) {
  const { t } = useTranslation();
  const { search, status, departmentId } = filters;

  const {
    data: requestsData,
    isLoading: loadingRequests,
    error: requestsError,
    refetch,
  } = useQuery({
    queryKey: ['device-requests', { search, status, departmentId }],
    queryFn: () => devicesApi.admin.getRequests(status),
    staleTime: 30000,
  });

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['device-stats'],
    queryFn: () => devicesApi.admin.getStats(),
    staleTime: 60000,
  });

  const allRequests = requestsData?.requests || [];
  const requests: DeviceChangeRequest[] = search
    ? allRequests.filter((r) => {
        const searchLower = search.toLowerCase();
        return (
          r.studentName?.toLowerCase().includes(searchLower) ||
          r.studentNumber?.toLowerCase().includes(searchLower) ||
          r.studentEmail?.toLowerCase().includes(searchLower)
        );
      })
    : allRequests;

  return {
    requests,
    stats,
    totalCount: requestsData?.totalCount || 0,
    pendingCount: requestsData?.pendingCount || 0,
    isLoading: loadingRequests || loadingStats,
    error: requestsError ? t('admin.requestsLoadError') : null,
    refetch,
  };
}

