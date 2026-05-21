import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { attendanceApi } from '@services/api/attendanceApi';
import type { UpcomingSessionMobile } from '@services/api/attendanceApi';

export function useNextUpcomingSession() {
  const query = useQuery({
    queryKey: ['upcoming-sessions-mobile'],
    queryFn: () => attendanceApi.getUpcomingSessions(),
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });

  const nextSession = useMemo<UpcomingSessionMobile | null>(() => {
    const list = query.data ?? [];
    if (list.length === 0) return null;
    const activeWithLocation = list.find(
      (s) => s.hasActiveSession && s.latitude != null && s.longitude != null,
    );
    if (activeWithLocation) return activeWithLocation;
    const withinSoon = list
      .filter((s) => s.latitude != null && s.longitude != null && s.minutesUntilStart >= 0)
      .sort((a, b) => a.minutesUntilStart - b.minutesUntilStart);
    return withinSoon[0] ?? null;
  }, [query.data]);

  return {
    nextSession,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
