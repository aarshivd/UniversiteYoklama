import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { reportsApi } from '@services/api/reportsApi';
import type { StudentCourseReport } from '@services/api/reportsApi';

export function useStudentReports(courseId?: number) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const allQuery = useQuery({
    queryKey: ['student-reports', user?.id],
    queryFn: () => reportsApi.getStudentAllCoursesReport(user!.id),
    enabled: !!user?.id && !courseId,
    staleTime: 5 * 60_000,
  });

  const courseQuery = useQuery({
    queryKey: ['student-reports', user?.id, courseId],
    queryFn: () => reportsApi.getStudentCourseReport(user!.id, courseId!),
    enabled: !!user?.id && !!courseId,
    staleTime: 5 * 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['student-reports', user?.id] });

  const reports = (allQuery.data ?? []) as StudentCourseReport[];
  const overallRate =
    reports.length > 0
      ? Math.round(reports.reduce((sum, r) => sum + r.attendancePercentage, 0) / reports.length)
      : 0;

  return {
    reports,
    courseReport: courseQuery.data ?? null,
    overallRate,
    loading: courseId ? courseQuery.isLoading : allQuery.isLoading,
    error: courseId ? courseQuery.error : allQuery.error,
    refresh,
  };
}
