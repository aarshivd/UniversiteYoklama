import { useState, useEffect, useCallback, useMemo } from 'react';
import { dashboardApi } from '@/services/api';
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
  data: TeacherDashboardData | null;
  rawData: TeacherDashboard | null;
  statistics: TeacherStatistics | null;
  todaySchedule: TodayScheduleItem[];
  activeSessions: ActiveSessionItem[];
  riskStudents: RiskStudent[];
  coursePerformance: CoursePerformanceItem[];
  pendingExcuses: PendingExcuseItem[];
  pendingExcusesCount: number;
  hasActiveSessions: boolean;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useTeacherDashboard(teacherId: number | undefined): UseTeacherDashboardResult {
  const [rawData, setRawData] = useState<TeacherDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError(null);

      const dashboardData = await dashboardApi.getTeacherDashboard(teacherId);
      setRawData(dashboardData);
    } catch (err) {
      console.error('Error fetching teacher dashboard:', err);
      setError('Dashboard verileri yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [teacherId]);

  // Transform rawData to statistics
  const statistics = useMemo<TeacherStatistics | null>(() => {
    if (!rawData) return null;

    return {
      totalCourses: rawData.totalCourses,
      totalStudents: rawData.totalStudents,
      activeSessions: rawData.activeSessions,
      weeklyAttendanceRate: rawData.weeklyAttendanceRate,
      monthlyAttendanceRate: rawData.monthlyAttendanceRate,
      pendingExcuses: 0, // Will be populated from separate call if needed
      todaySessionsCount: rawData.todaySchedule.length,
    };
  }, [rawData]);

  // Extract today's schedule
  const todaySchedule = useMemo<TodayScheduleItem[]>(() => {
    if (!rawData?.todaySchedule) return [];
    return rawData.todaySchedule;
  }, [rawData?.todaySchedule]);

  // Extract active sessions from today's schedule
  const activeSessions = useMemo<ActiveSessionItem[]>(() => {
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
  const riskStudents = useMemo<RiskStudent[]>(() => {
    // This would typically come from a separate API call
    // For now, return empty array
    return [];
  }, []);

  // Mock data for course performance (would come from reports API in production)
  const coursePerformance = useMemo<CoursePerformanceItem[]>(() => {
    // This would typically come from a separate API call
    return [];
  }, []);

  // Mock data for pending excuses (would come from excuses API in production)
  const pendingExcuses = useMemo<PendingExcuseItem[]>(() => {
    // This would typically come from a separate API call
    return [];
  }, []);

  const pendingExcusesCount = useMemo(() => pendingExcuses.length, [pendingExcuses]);
  const hasActiveSessions = useMemo(() => activeSessions.length > 0, [activeSessions]);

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

  useEffect(() => {
    fetchDashboard();

    // Auto-refetch every 30 seconds
    const interval = setInterval(fetchDashboard, 30000);

    return () => clearInterval(interval);
  }, [fetchDashboard]);

  return {
    data,
    rawData,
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
    refetch: fetchDashboard,
  };
}
