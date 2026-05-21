import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { coursesApi } from '@services/api/coursesApi';
import type { Course } from '@services/api/coursesApi';
import { useCurrentSemester } from './useCurrentSemester';

export function useStudentCourses(semesterIdOverride?: number | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { currentSemester } = useCurrentSemester();
  const semesterId = semesterIdOverride ?? currentSemester?.id ?? null;

  const query = useQuery({
    queryKey: ['student-courses', user?.id, semesterId],
    queryFn: () => coursesApi.getByStudent(user!.id, semesterId),
    enabled: !!user?.id,
    staleTime: 5 * 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['student-courses', user?.id] });

  return {
    courses: (query.data ?? []) as Course[],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
