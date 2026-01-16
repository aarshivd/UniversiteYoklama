import { useState, useEffect, useCallback, useMemo } from 'react';
import { dashboardApi } from '@/services/api';
import type { StudentDashboard } from '@/types/dashboard.types';
import type { StudentDashboardData, ActiveSession } from '../types';

interface UseStudentDashboardResult {
  data: StudentDashboardData | null;
  activeSessions: ActiveSession[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useStudentDashboard(studentId: number | undefined): UseStudentDashboardResult {
  const [rawData, setRawData] = useState<StudentDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!studentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const dashboardData = await dashboardApi.getStudentDashboard(studentId);
      setRawData(dashboardData);
    } catch (err) {
      console.error('Error fetching student dashboard:', err);
      setError('Dashboard verileri yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  // Transform rawData to StudentDashboardData format
  const data = useMemo<StudentDashboardData | null>(() => {
    if (!rawData) return null;

    return {
      statistics: {
        totalCourses: rawData.enrolledCourses,
        attendanceRate: rawData.overallAttendanceRate,
        totalAttendance: 0, // Not provided by API, could be calculated
        upcomingClasses: rawData.todaySchedule.filter(s => !s.alreadyAttended).length,
      },
      todaySchedule: rawData.todaySchedule.map(item => ({
        courseId: item.courseId,
        courseName: item.courseName,
        courseCode: item.courseCode,
        classroomName: item.classroomName,
        buildingName: item.buildingName,
        startTime: item.startTime,
        endTime: item.endTime,
        sessionType: item.sessionType,
        teacherName: item.teacherName,
        hasActiveSession: item.hasActiveSession,
        activeSessionId: item.activeSessionId,
        alreadyAttended: item.alreadyAttended,
      })),
      recentAttendance: [], // Would need separate API call if needed
    };
  }, [rawData]);

  // Extract active sessions from todaySchedule
  const activeSessions = useMemo<ActiveSession[]>(() => {
    if (!rawData?.todaySchedule) return [];

    return rawData.todaySchedule
      .filter(item => item.hasActiveSession && !item.alreadyAttended)
      .map(item => ({
        sessionId: item.activeSessionId || 0,
        courseId: item.courseId,
        courseCode: item.courseCode,
        courseName: item.courseName,
        teacherName: item.teacherName,
        classroomName: item.classroomName,
        startTime: item.startTime,
        endTime: item.endTime,
        remainingTime: 300, // Default 5 minutes, would need real calculation
        qrCodeExpiry: 30,
      }));
  }, [rawData?.todaySchedule]);

  useEffect(() => {
    fetchDashboard();

    // Auto-refetch every 30 seconds
    const interval = setInterval(fetchDashboard, 30000);

    return () => clearInterval(interval);
  }, [fetchDashboard]);

  return {
    data,
    activeSessions,
    isLoading,
    error,
    refetch: fetchDashboard
  };
}
