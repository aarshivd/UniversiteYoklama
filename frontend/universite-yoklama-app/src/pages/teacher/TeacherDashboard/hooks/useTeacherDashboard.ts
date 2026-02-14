import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { TeacherDashboard, RecentSession, TeacherPerformance, TeacherUpcomingCourse } from '@/types/dashboard.types';
import type {
  TeacherDashboardData,
  TeacherStatistics,
  TodayScheduleItem,
  ActiveSessionItem,
  RiskStudent,
  CoursePerformanceItem,
  PendingExcuseItem,
} from '../types';

interface UseTeacherDashboardResult {
  readonly data: TeacherDashboardData | null;
  readonly rawData: TeacherDashboard | null;
  readonly statistics: TeacherStatistics | null;
  readonly todaySchedule: readonly TodayScheduleItem[];
  readonly activeSessions: readonly ActiveSessionItem[];
  readonly riskStudents: readonly RiskStudent[];
  readonly coursePerformance: readonly CoursePerformanceItem[];
  readonly pendingExcuses: readonly PendingExcuseItem[];
  readonly recentSessions: readonly RecentSession[];
  readonly performance: TeacherPerformance | null;
  readonly upcomingCourses: readonly TeacherUpcomingCourse[];
  readonly pendingExcusesCount: number;
  readonly hasActiveSessions: boolean;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => void;
  readonly selectedSemesterId: number | null;
  readonly setSelectedSemesterId: (id: number | null) => void;
  readonly hasSemesters: boolean;
}

export function useTeacherDashboard(teacherId: number | undefined): UseTeacherDashboardResult {
  // Semester selection
  const { selectedSemesterId, setSelectedSemesterId, hasSemesters } = useSelectedSemester();

  // React Query - Dashboard data
  const {
    data: rawData,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['teacher-dashboard', teacherId, selectedSemesterId],
    queryFn: () => dashboardApi.getTeacherDashboard(teacherId!, selectedSemesterId),
    enabled: !!teacherId,
    staleTime: 30000,
    refetchInterval: 30000,
  });

  // Error handling
  const error = useMemo(() => {
    if (queryError) {
      return handleApiError(queryError, {
        showToast: false,
        defaultMessage: 'Dashboard verileri yüklenemedi',
      });
    }
    return null;
  }, [queryError]);

  // Transform rawData.statistics to TeacherStatistics
  const statistics = useMemo<TeacherStatistics | null>(() => {
    if (!rawData?.statistics) return null;

    const stats = rawData.statistics;
    return {
      totalCourses: stats.totalCourses ?? 0,
      totalStudents: stats.totalStudents ?? 0,
      activeSessionsCount: stats.activeSessionsCount ?? 0,
      averageAttendanceRate: stats.averageAttendanceRate ?? 0,
      todaySessions: stats.todaySessions ?? 0,
      totalSessionsThisMonth: stats.totalSessionsThisMonth ?? 0,
      lowAttendanceCourses: stats.lowAttendanceCourses ?? 0,
    };
  }, [rawData?.statistics]);

  // Extract today's schedule
  const todaySchedule = useMemo<readonly TodayScheduleItem[]>(() => {
    if (!rawData?.todaySchedule) return [];
    return rawData.todaySchedule;
  }, [rawData?.todaySchedule]);

  // Extract active sessions from today's schedule
  const activeSessions = useMemo<readonly ActiveSessionItem[]>(() => {
    if (!rawData?.todaySchedule) return [];

    return rawData.todaySchedule
      .filter(item => item.hasActiveSession || item.status === 'Active' || item.status === 'InProgress')
      .map(item => ({
        sessionId: item.activeSessionId ?? 0,
        courseId: item.courseId,
        courseCode: item.courseCode,
        courseName: item.courseName,
        classroomName: item.classroomName,
        startTime: item.startTime,
        endTime: item.endTime,
        sessionType: item.sessionType,
        attendedCount: 0,
        totalStudents: item.studentCount,
        remainingTime: 0,
        attendanceRate: 0,
      }));
  }, [rawData?.todaySchedule]);

  // Course performance from backend courses data
  const coursePerformance = useMemo<readonly CoursePerformanceItem[]>(() => {
    if (!rawData?.courses) return [];
    return rawData.courses.map(c => ({
      courseId: c.courseId,
      courseCode: c.courseCode,
      courseName: c.courseName,
      studentCount: c.studentCount,
      totalSessions: c.totalSessions,
      averageAttendance: c.attendanceRate,
      riskStudentsCount: 0,
      classroomName: c.classroomName,
      buildingName: c.buildingName,
    }));
  }, [rawData?.courses]);

  // Recent sessions from backend
  const recentSessions = useMemo<readonly RecentSession[]>(() => {
    return rawData?.recentSessions ?? [];
  }, [rawData?.recentSessions]);

  // Performance from backend
  const performance = useMemo<TeacherPerformance | null>(() => {
    return rawData?.performance ?? null;
  }, [rawData?.performance]);

  // Upcoming courses from backend
  const upcomingCourses = useMemo<readonly TeacherUpcomingCourse[]>(() => {
    return rawData?.upcomingCourses ?? [];
  }, [rawData?.upcomingCourses]);

  // Risk students (not provided by dashboard API, empty for now)
  const riskStudents = useMemo<readonly RiskStudent[]>(() => {
    return [];
  }, []);

  // Pending excuses (not provided by dashboard API, empty for now)
  const pendingExcuses = useMemo<readonly PendingExcuseItem[]>(() => {
    return [];
  }, []);

  const pendingExcusesCount = useMemo(() => pendingExcuses.length, [pendingExcuses]);
  const hasActiveSessions = useMemo(() => activeSessions.length > 0, [activeSessions]);

  const handleRefetch = useCallback(() => {
    void refetch();
  }, [refetch]);

  // Combine all data
  const data = useMemo<TeacherDashboardData | null>(() => {
    if (!statistics) return null;

    return {
      statistics,
      todaySchedule,
      activeSessions,
      riskStudents,
      coursePerformance,
      pendingExcuses,
      recentSessions,
      performance,
      upcomingCourses,
    };
  }, [statistics, todaySchedule, activeSessions, riskStudents, coursePerformance, pendingExcuses, recentSessions, performance, upcomingCourses]);

  return {
    data,
    rawData: rawData ?? null,
    statistics,
    todaySchedule,
    activeSessions,
    riskStudents,
    coursePerformance,
    pendingExcuses,
    recentSessions,
    performance,
    upcomingCourses,
    pendingExcusesCount,
    hasActiveSessions,
    isLoading,
    error,
    refetch: handleRefetch,
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
  };
}
