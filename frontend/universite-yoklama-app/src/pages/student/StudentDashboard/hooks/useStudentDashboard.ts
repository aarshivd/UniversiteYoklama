import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { StudentDashboard } from '@/types/dashboard.types';
import type { StudentDashboardData, ActiveSession } from '../types';

interface UseStudentDashboardResult {
  data: StudentDashboardData | null;
  activeSessions: ActiveSession[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// Calculate remaining time until end of session
const calculateRemainingTime = (endTime: string): number => {
  const now = new Date();
  const end = new Date();
  const timeParts = endTime.split(':');
  const hours = Number.parseInt(timeParts[0] || '0', 10);
  const minutes = Number.parseInt(timeParts[1] || '0', 10);
  end.setHours(hours, minutes, 0, 0);
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
};

// QR code expiry constant (configurable)
const QR_CODE_EXPIRY_SECONDS = 30;

export function useStudentDashboard(studentId: number | undefined): UseStudentDashboardResult {
  // React Query for data fetching with auto-refetch
  const {
    data: rawData = null,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery<StudentDashboard | null>({
    queryKey: ['student-dashboard', studentId],
    queryFn: () => dashboardApi.getStudentDashboard(studentId!),
    enabled: !!studentId,
    staleTime: 30000,
    refetchInterval: 30000, // Auto-refetch every 30 seconds
  });

  // Handle error with utility
  const error = queryError
    ? handleApiError(queryError, {
        showToast: false,
        defaultMessage: 'Dashboard verileri yüklenemedi',
      })
    : null;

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

  // Extract active sessions from todaySchedule with dynamic remaining time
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
        remainingTime: calculateRemainingTime(item.endTime),
        qrCodeExpiry: QR_CODE_EXPIRY_SECONDS,
      }));
  }, [rawData?.todaySchedule]);

  return {
    data,
    activeSessions,
    isLoading,
    error,
    refetch: () => void refetch(),
  };
}
