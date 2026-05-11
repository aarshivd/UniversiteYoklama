import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherDashboardApi } from '@services/api/teacherDashboardApi';

export function useTeacherDashboard(semesterId?: number | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['teacher-dashboard', user?.id, semesterId],
    queryFn: () => teacherDashboardApi.getTeacherDashboard(user!.id, semesterId),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['teacher-dashboard', user?.id] });

  return {
    dashboard: query.data ?? null,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
