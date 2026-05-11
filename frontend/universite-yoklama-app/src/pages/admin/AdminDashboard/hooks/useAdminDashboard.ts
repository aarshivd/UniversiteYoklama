import { useState, useEffect, useCallback, useMemo } from 'react';
import { dashboardApi, devicesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { AdminDepartmentDashboard } from '../types';

const AUTO_REFRESH_INTERVAL = 60000;

export function useAdminDashboard() {
  const [data, setData] = useState<AdminDepartmentDashboard | null>(null);
  const [pendingDeviceRequestsCount, setPendingDeviceRequestsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { selectedSemesterId, setSelectedSemesterId, hasSemesters, hasCurrentSemester } = useSelectedSemester();

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [dashboardResult, deviceStats] = await Promise.all([
        dashboardApi.getAdminDashboard(selectedSemesterId),
        devicesApi.admin.getStats().catch(() => null),
      ]);
      setData(dashboardResult);
      setPendingDeviceRequestsCount(deviceStats?.pendingRequests ?? 0);
    } catch (err: unknown) {
      console.error('Admin dashboard fetch error:', err);
      const errorMessage = handleApiError(err, {
        showToast: false,
        defaultMessage: 'Dashboard verileri yüklenemedi',
      });
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [selectedSemesterId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, AUTO_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  const statistics = useMemo(() => data?.statistics, [data]);
  const todaySessions = useMemo(() => data?.todaySessions || [], [data]);
  const recentActivities = useMemo(() => data?.recentActivities || [], [data]);

  const activeSessionsCount = useMemo(
    () => todaySessions.filter((s) => s.isActive).length,
    [todaySessions]
  );

  const pendingItems = useMemo(
    () => ({
      pendingExcuses: statistics?.pendingExcuses || 0,
      pendingDeviceRequests: pendingDeviceRequestsCount,
      scheduleConflicts: 0,
    }),
    [statistics, pendingDeviceRequestsCount]
  );

  return {
    data,
    statistics,
    todaySessions,
    recentActivities,
    activeSessionsCount,
    pendingItems,
    isLoading,
    error,
    refetch: fetchData,
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
    hasCurrentSemester,
  };
}

