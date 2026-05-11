import { useQuery, useQueryClient } from '@tanstack/react-query';
import { excusesApi } from '@services/api/excusesApi';
import type { Excuse } from '@services/api/excusesApi';

export function useStudentExcuses() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['student-excuses'],
    queryFn: () => excusesApi.getMyExcuses(),
    staleTime: 60_000,
  });

  const excusableSessions = useQuery({
    queryKey: ['excusable-sessions'],
    queryFn: () => excusesApi.getExcusableSessions(),
    staleTime: 2 * 60_000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['student-excuses'] });
    queryClient.invalidateQueries({ queryKey: ['excusable-sessions'] });
  };

  const excuses = (query.data ?? []) as Excuse[];
  const pendingCount = excuses.filter((e) => e.status === 'Pending').length;
  const approvedCount = excuses.filter((e) => e.status === 'Approved').length;
  const rejectedCount = excuses.filter((e) => e.status === 'Rejected').length;

  return {
    excuses,
    pendingCount,
    approvedCount,
    rejectedCount,
    excusableSessions: excusableSessions.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
