import { useQuery } from '@tanstack/react-query';
import { devicesApi } from '@/services/api';
import type { RequestFilters, DeviceChangeRequest, DeviceStats } from '../types';

export function useDeviceRequests(filters: RequestFilters = { search: '' }) {
  const { search, status, departmentId } = filters;

  // Fetch device change requests
  const {
    data: requestsData,
    isLoading: loadingRequests,
    error: requestsError,
    refetch,
  } = useQuery({
    queryKey: ['device-requests', { search, status, departmentId }],
    queryFn: () => devicesApi.getChangeRequests({ status, departmentId }),
    staleTime: 30000,
  });

  // Fetch device stats
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['device-stats'],
    queryFn: () => devicesApi.getStats(),
    staleTime: 60000,
  });

  // Client-side filtering for search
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
    stats: stats as DeviceStats | undefined,
    totalCount: requestsData?.totalCount || 0,
    pendingCount: requestsData?.pendingCount || 0,
    isLoading: loadingRequests || loadingStats,
    error: requestsError ? 'Talepler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
