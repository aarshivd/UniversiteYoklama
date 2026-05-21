import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { attendanceApi } from '@services/api/attendanceApi';
import type { StudentAttendance } from '@services/api/attendanceApi';
import { useCurrentSemester } from './useCurrentSemester';

export function useAttendanceHistory(courseId?: number, semesterIdOverride?: number | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { currentSemester } = useCurrentSemester();
  const semesterId = semesterIdOverride ?? currentSemester?.id ?? null;

  const query = useQuery({
    queryKey: ['attendance-history', user?.id, courseId, semesterId],
    queryFn: () =>
      courseId
        ? attendanceApi.getStudentCourseHistory(user!.id, courseId)
        : attendanceApi.getStudentHistory(user!.id, semesterId),
    enabled: !!user?.id,
    staleTime: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['attendance-history', user?.id] });

  const records = (query.data ?? []) as StudentAttendance[];
  const presentCount = records.filter((r) => r.isPresent).length;
  const excusedCount = records.filter((r) => r.isExcused).length;
  const absentCount = records.length - presentCount;
  const attendanceRate = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

  return {
    records,
    presentCount,
    excusedCount,
    absentCount,
    attendanceRate,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
