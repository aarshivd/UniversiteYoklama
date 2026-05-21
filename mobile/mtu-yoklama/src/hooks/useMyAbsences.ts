import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { absenceLimitsApi } from '@services/api/absenceLimitsApi';

export function useMyAbsences() {
  const { user } = useAuthStore();

  return useQuery({
    queryKey: ['my-absences', user?.id],
    queryFn: () => absenceLimitsApi.getMyAbsences(),
    enabled: !!user?.id,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
}
