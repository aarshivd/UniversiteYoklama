import { useState, useEffect, useCallback, useMemo } from 'react';
import { dashboardApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { AdminDepartmentDashboard } from '../types';

const AUTO_REFRESH_INTERVAL = 60000; // 60 seconds

export function useAdminDashboard() {
  const [data, setData] = useState<AdminDepartmentDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dönem seçimi
  const { selectedSemesterId, setSelectedSemesterId, hasSemesters, hasCurrentSemester } = useSelectedSemester();

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await dashboardApi.getAdminDashboard(selectedSemesterId);
      setData(result);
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

  // Initial fetch and auto-refresh
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, AUTO_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Computed values
  const statistics = useMemo(() => data?.statistics, [data]);
  const todaySessions = useMemo(() => data?.todaySessions || [], [data]);
  const recentActivities = useMemo(() => data?.recentActivities || [], [data]);

  // Calculate active sessions count
  const activeSessionsCount = useMemo(
    () => todaySessions.filter((s) => s.isActive).length,
    [todaySessions]
  );

  // Pending items (excuses only from statistics, others would come from additional APIs)
  const pendingItems = useMemo(
    () => ({
      pendingExcuses: statistics?.pendingExcuses || 0,
      pendingDeviceRequests: 0, // Would need additional API
      scheduleConflicts: 0, // Would need additional API
    }),
    [statistics]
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
    // Dönem seçimi
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
    hasCurrentSemester,
  };
}
