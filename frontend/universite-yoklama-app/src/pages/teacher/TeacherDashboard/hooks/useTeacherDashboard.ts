import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { TeacherDashboard } from '@/types/dashboard.types';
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
  readonly pendingExcusesCount: number;
  readonly hasActiveSessions: boolean;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => void;
}

export function useTeacherDashboard(teacherId: number | undefined): UseTeacherDashboardResult {
  // React Query - Dashboard data
  const {
    data: rawData,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['teacher-dashboard', teacherId],
    queryFn: () => dashboardApi.getTeacherDashboard(teacherId!),
    enabled: !!teacherId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 30000, // Auto-refetch every 30 seconds
  });

  // Error handling with handleApiError
  const error = useMemo(() => {
    if (queryError) {
      return handleApiError(queryError, {
        showToast: false,
        defaultMessage: 'Dashboard verileri yüklenemedi',
      });
    }
    return null;
  }, [queryError]);

  // Transform rawData to statistics with safe defaults
  const statistics = useMemo<TeacherStatistics | null>(() => {
    if (!rawData) return null;

    return {
      totalCourses: rawData.totalCourses ?? 0,
      totalStudents: rawData.totalStudents ?? 0,
      activeSessions: rawData.activeSessions ?? 0,
      weeklyAttendanceRate: rawData.weeklyAttendanceRate ?? 0,
      monthlyAttendanceRate: rawData.monthlyAttendanceRate ?? 0,
      pendingExcuses: 0, // Will be populated from separate call if needed
      todaySessionsCount: rawData.todaySchedule?.length ?? 0,
    };
  }, [rawData]);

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
        sessionId: 0, // Would need actual session ID from API
        courseId: item.courseId,
        courseCode: item.courseCode,
        courseName: item.courseName,
        classroomName: item.classroomName,
        startTime: item.startTime,
        endTime: item.endTime,
        sessionType: item.sessionType,
        attendedCount: 0, // Would need real data from API
        totalStudents: item.studentCount,
        remainingTime: 0, // Would need calculation based on endTime
        attendanceRate: 0,
      }));
  }, [rawData?.todaySchedule]);

  // Mock data for risk students (would come from reports API in production)
  const riskStudents = useMemo<readonly RiskStudent[]>(() => {
    // This would typically come from a separate API call
    // For now, return empty array
    return [];
  }, []);

  // Mock data for course performance (would come from reports API in production)
  const coursePerformance = useMemo<readonly CoursePerformanceItem[]>(() => {
    // This would typically come from a separate API call
    return [];
  }, []);

  // Mock data for pending excuses (would come from excuses API in production)
  const pendingExcuses = useMemo<readonly PendingExcuseItem[]>(() => {
    // This would typically come from a separate API call
    return [];
  }, []);

  const pendingExcusesCount = useMemo(() => pendingExcuses.length, [pendingExcuses]);
  const hasActiveSessions = useMemo(() => activeSessions.length > 0, [activeSessions]);

  // Wrap refetch to return void instead of Promise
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
    };
  }, [statistics, todaySchedule, activeSessions, riskStudents, coursePerformance, pendingExcuses]);

  return {
    data,
    rawData: rawData ?? null,
    statistics,
    todaySchedule,
    activeSessions,
    riskStudents,
    coursePerformance,
    pendingExcuses,
    pendingExcusesCount,
    hasActiveSessions,
    isLoading,
    error,
    refetch: handleRefetch,
  };
}
