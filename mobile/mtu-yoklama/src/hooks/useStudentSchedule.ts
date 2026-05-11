import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherScheduleApi } from '@services/api/teacherScheduleApi';

function getWeekRange(weekOffset: number): { startDate: string; endDate: string } {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7) + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return {
    startDate: monday.toISOString().split('T')[0] ?? '',
    endDate: sunday.toISOString().split('T')[0] ?? '',
  };
}

/**
 * Öğrenci haftalık programı.
 * /api/schedule/weekly endpoint'i role-aware — student için GetStudentWeeklyScheduleAsync döner.
 * /api/schedule/expanded de role-aware filtreler sessions.
 */
export function useStudentWeeklySchedule(weekOffset = 0) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { startDate, endDate } = getWeekRange(weekOffset);

  const query = useQuery({
    queryKey: ['student-schedule', user?.id, weekOffset],
    queryFn: () =>
      weekOffset === 0
        ? teacherScheduleApi.getWeeklySchedule()
        : teacherScheduleApi.getExpandedSchedule({ startDate, endDate }).then((sessions) => ({
            weekStartDate: startDate,
            weekEndDate: endDate,
            days: Array.from({ length: 7 }, (_, i) => {
              const backendDow = (i + 1) % 7; // 0→1=Pzt, 5→6=Cmt, 6→0=Paz
              return {
                dayOfWeek: backendDow,
                dateLabel: new Date(
                  new Date(startDate).getTime() + i * 86400_000,
                ).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
                sessions: sessions.filter((s) => s.dayOfWeek === backendDow),
              };
            }),
          })),
    enabled: !!user?.id && user.userType === 'Student',
    staleTime: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['student-schedule', user?.id] });

  return {
    schedule: query.data ?? null,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
    weekStartDate: startDate,
    weekEndDate: endDate,
  };
}
