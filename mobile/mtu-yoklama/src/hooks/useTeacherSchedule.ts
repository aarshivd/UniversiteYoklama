import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherScheduleApi } from '@services/api/teacherScheduleApi';
import type { ExpandedSession, WeeklySchedule } from '@/types/teacher.types';

function getWeekRange(weekOffset: number): { startDate: string; endDate: string; mondayDate: Date } {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon...
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7) + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return {
    startDate: monday.toISOString().split('T')[0] ?? '',
    endDate: sunday.toISOString().split('T')[0] ?? '',
    mondayDate: monday,
  };
}

function buildIsoForDayAndTime(weekMonday: Date, dayOffsetFromMonday: number, hhmm: string): string {
  const [hh = 0, mm = 0] = (hhmm ?? '00:00').split(':').map(Number);
  const d = new Date(weekMonday);
  d.setDate(weekMonday.getDate() + dayOffsetFromMonday);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
}

// Backend C# DayOfWeek: 0=Pazar, 1=Pzt, ..., 6=Cmt
// Display order: 0=Pzt, 1=Sal, ..., 6=Paz
function dayIndexToBackendDow(displayIdx: number): number {
  return (displayIdx + 1) % 7;
}

function dayIndexFromBackendDow(backendDow: number): number {
  // 1→0, 2→1, ..., 6→5, 0→6
  return backendDow === 0 ? 6 : backendDow - 1;
}

function normalizeWeeklyToExpanded(
  weekly: any,
  weekMonday: Date,
): WeeklySchedule {
  // Backend WeeklyScheduleDto.Days[]: { dayOfWeek, dayName, sessions[] }
  // Where sessions = ScheduleSessionDto: { sessionTemplateId, courseId, courseCode, courseName,
  //                                         startTime "HH:mm", endTime "HH:mm", classroomId, classroomName,
  //                                         buildingName, sessionType, teacherId, teacherName }
  const days = Array.from({ length: 7 }, (_, i) => {
    const backendDow = dayIndexToBackendDow(i);
    const day = (weekly?.days ?? []).find((d: any) => d.dayOfWeek === backendDow);
    const dateLabel = new Date(
      weekMonday.getTime() + i * 86400_000,
    ).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

    const sessions: ExpandedSession[] = ((day?.sessions ?? []) as any[]).map((s) => {
      const startISO = buildIsoForDayAndTime(weekMonday, i, s.startTime ?? '00:00');
      const endISO = buildIsoForDayAndTime(weekMonday, i, s.endTime ?? '00:00');
      const isExam = s.sessionType === 'Exam' || !!s.examSessionId;
      return {
        sessionTemplateId: isExam ? undefined : s.sessionTemplateId,
        examSessionId: s.examSessionId,
        courseId: s.courseId,
        courseCode: s.courseCode,
        courseName: s.courseName,
        classroomId: s.classroomId,
        classroomName: s.classroomName,
        buildingName: s.buildingName,
        sessionType: isExam ? 'Exam' : s.sessionType,
        examType: s.examType,
        startDateTime: startISO,
        endDateTime: endISO,
        dayOfWeek: backendDow,
        isRecurring: !isExam,
      } as ExpandedSession;
    });

    return { dayOfWeek: backendDow, dateLabel, sessions };
  });

  return {
    weekStartDate: weekly?.weekStartDate ?? '',
    weekEndDate: weekly?.weekEndDate ?? '',
    days,
  };
}

export function useTeacherWeeklySchedule(weekOffset = 0) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { startDate, endDate, mondayDate } = getWeekRange(weekOffset);

  const query = useQuery({
    queryKey: ['teacher-schedule', user?.id, weekOffset],
    queryFn: async (): Promise<WeeklySchedule> => {
      if (weekOffset === 0) {
        const weekly = await teacherScheduleApi.getWeeklySchedule();
        return normalizeWeeklyToExpanded(weekly, mondayDate);
      }
      const sessions = await teacherScheduleApi.getExpandedSchedule({ startDate, endDate });
      const days = Array.from({ length: 7 }, (_, i) => {
        const backendDow = dayIndexToBackendDow(i);
        const dateLabel = new Date(
          mondayDate.getTime() + i * 86400_000,
        ).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
        // ExpandedSessionDto has no dayOfWeek — derive from startDateTime
        const daySessions = sessions.filter((s) => {
          if (!s.startDateTime) return false;
          return new Date(s.startDateTime).getDay() === backendDow;
        }).map((s) => ({ ...s, dayOfWeek: backendDow }));
        return { dayOfWeek: backendDow, dateLabel, sessions: daySessions };
      });
      return { weekStartDate: startDate, weekEndDate: endDate, days };
    },
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['teacher-schedule', user?.id] });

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

export { dayIndexFromBackendDow };
