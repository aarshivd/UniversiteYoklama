import { useQuery } from '@tanstack/react-query';
import { semestersApi } from '@services/api/semestersApi';
import type { Semester } from '@services/api/semestersApi';

export function useCurrentSemester() {
  const query = useQuery({
    queryKey: ['current-semester'],
    queryFn: () => semestersApi.getCurrent(),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  });

  return {
    currentSemester: query.data ?? null,
    loading: query.isLoading,
    error: query.error,
    refresh: query.refetch,
  };
}

export function useSemester(id: number | null | undefined) {
  return useQuery<Semester | null>({
    queryKey: ['semester', id],
    queryFn: () => semestersApi.getById(id!),
    enabled: !!id,
    staleTime: 5 * 60_000,
  });
}
