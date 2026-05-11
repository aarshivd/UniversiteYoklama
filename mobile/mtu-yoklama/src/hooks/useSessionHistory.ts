import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherSessionHistoryApi } from '@services/api/teacherSessionHistoryApi';
import type { SessionHistoryFilters } from '@/types/teacher.types';

export function useSessionHistory(filters: SessionHistoryFilters = {}, page = 1) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['session-history', user?.id, filters, page],
    queryFn: () => teacherSessionHistoryApi.getTeacherSessions(user!.id, filters, page),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 30_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['session-history', user?.id] });

  return {
    result: query.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 },
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useSessionDetail(sessionId: number | null) {
  const query = useQuery({
    queryKey: ['session-detail', sessionId],
    queryFn: () => teacherSessionHistoryApi.getSessionDetail(sessionId!),
    enabled: !!sessionId,
    staleTime: 60_000,
  });

  return {
    detail: query.data ?? null,
    loading: query.isLoading,
    error: query.error,
  };
}
