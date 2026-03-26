import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { StudentDashboard } from '@/types/dashboard.types';
import type { StudentDashboardData, ActiveSession } from '../types';

interface UseStudentDashboardResult {
  data: StudentDashboardData | null;
  activeSessions: ActiveSession[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  selectedSemesterId: number | null;
  setSelectedSemesterId: (id: number | null) => void;
  hasSemesters: boolean;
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
  const { selectedSemesterId, setSelectedSemesterId, hasSemesters } = useSelectedSemester();

  const {
    data: rawData = null,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery<StudentDashboard | null>({
    queryKey: ['student-dashboard', studentId, selectedSemesterId],
    queryFn: () => dashboardApi.getStudentDashboard(studentId!, selectedSemesterId),
    enabled: !!studentId && selectedSemesterId !== null,
    staleTime: 15000,
    refetchInterval: 15000,
  });

  const error = queryError
    ? handleApiError(queryError, {
        showToast: false,
        defaultMessage: 'Dashboard verileri yüklenemedi',
      })
    : null;

  // Transform rawData to StudentDashboardData format (nested backend → local types)
  const data = useMemo<StudentDashboardData | null>(() => {
    if (!rawData) return null;

    return {
      statistics: {
        totalCourses: rawData.statistics?.totalCourses ?? 0,
        attendanceRate: rawData.statistics?.overallAttendanceRate ?? 0,
        attendedSessions: rawData.statistics?.attendedSessions ?? 0,
        missedSessions: rawData.statistics?.missedSessions ?? 0,
        totalSessions: rawData.statistics?.totalSessions ?? 0,
        coursesAtRisk: rawData.statistics?.coursesAtRisk ?? 0,
        todayScheduleCount: rawData.statistics?.todayScheduleCount ?? rawData.todaySchedule?.length ?? 0,
      },
      todaySchedule: (rawData.todaySchedule ?? []).map(item => ({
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
        status: (item as any).status ?? '',
      })),
      recentAttendances: rawData.recentAttendances ?? [],
      performance: rawData.performance ?? null,
      riskCourses: rawData.riskCourses ?? [],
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
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
  };
}
