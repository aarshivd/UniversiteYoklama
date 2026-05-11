import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { coursesApi } from '@services/api/coursesApi';
import type { Course } from '@services/api/coursesApi';

export function useStudentCourses() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['student-courses', user?.id],
    queryFn: () => coursesApi.getByStudent(user!.id),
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
