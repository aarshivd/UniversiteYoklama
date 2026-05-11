import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { dashboardApi } from '@services/api/dashboardApi';

export function useStudentDashboard(semesterId?: number | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['student-dashboard', user?.id, semesterId],
    queryFn: () => dashboardApi.getStudentDashboard(user!.id, semesterId),
    enabled: !!user?.id,
    staleTime: 60_000,
    refetchInterval: 120_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['student-dashboard', user?.id] });

  return {
    dashboard: query.data ?? null,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
