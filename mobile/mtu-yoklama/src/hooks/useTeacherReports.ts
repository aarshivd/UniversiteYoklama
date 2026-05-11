import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherReportsApi } from '@services/api/teacherReportsApi';
import type { ReportFilter, TeacherCoursesOverview } from '@/types/teacher.types';

export function useTeacherReports(filter?: ReportFilter) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const coursesQuery = useQuery({
    queryKey: ['teacher-reports', user?.id, filter],
    queryFn: () => teacherReportsApi.getAllCoursesReport(user!.id, filter),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 60_000,
  });

  const overviewQuery = useQuery({
    queryKey: ['teacher-courses-overview', user?.id],
    queryFn: () => teacherReportsApi.getCoursesOverview(user!.id),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 60_000,
  });

  // Backend returns TeacherCourseOverview[] per-course; we aggregate client-side.
  const overview: TeacherCoursesOverview | null = useMemo(() => {
    const rows = overviewQuery.data;
    if (!rows || rows.length === 0) return null;
    const totalCourses = rows.length;
    const totalStudents = rows.reduce((sum, r) => sum + (r.enrolledStudentsCount ?? 0), 0);
    const totalSessions = rows.reduce((sum, r) => sum + (r.totalSessionsCount ?? 0), 0);

    // avgAttendanceRate + atRiskStudents come from the richer courseReports if available.
    const reports = coursesQuery.data ?? [];
    const avgAttendanceRate = reports.length > 0
      ? reports.reduce((sum, r) => sum + (r.attendanceRate ?? 0), 0) / reports.length
      : 0;
    const atRiskStudents = reports.reduce((sum, r) => sum + (r.atRiskCount ?? 0), 0);

    return { totalCourses, totalStudents, totalSessions, avgAttendanceRate, atRiskStudents };
  }, [overviewQuery.data, coursesQuery.data]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['teacher-reports', user?.id] });
    queryClient.invalidateQueries({ queryKey: ['teacher-courses-overview', user?.id] });
    queryClient.invalidateQueries({ queryKey: ['risk-summary', user?.id] });
  };

  return {
    courseReports: coursesQuery.data ?? [],
    overview,
    loading: coursesQuery.isLoading || overviewQuery.isLoading,
    refreshing: (coursesQuery.isFetching || overviewQuery.isFetching) && !coursesQuery.isLoading,
    error: coursesQuery.error,
    refresh,
  };
}

export function useCourseSessionsReport(courseId: number | null) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['course-sessions-report', user?.id, courseId],
    queryFn: () => teacherReportsApi.getCourseSessions(user!.id, courseId!),
    enabled: !!user?.id && !!courseId && user.userType === 'Teacher',
    staleTime: 30_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['course-sessions-report', user?.id, courseId] });

  return {
    sessions: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useSessionAttendanceReport(sessionId: number | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['session-attendance-report', sessionId],
    queryFn: () => teacherReportsApi.getSessionReport(sessionId!),
    enabled: !!sessionId,
    staleTime: 30_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['session-attendance-report', sessionId] });

  return {
    report: query.data ?? null,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useRiskSummary(filter?: ReportFilter) {
  const { user } = useAuthStore();

  const query = useQuery({
    queryKey: ['risk-summary', user?.id, filter],
    queryFn: () => teacherReportsApi.getRiskSummary(user!.id, filter),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 60_000,
  });

  return {
    riskSummary: query.data ?? null,
    loading: query.isLoading,
    error: query.error,
  };
}
