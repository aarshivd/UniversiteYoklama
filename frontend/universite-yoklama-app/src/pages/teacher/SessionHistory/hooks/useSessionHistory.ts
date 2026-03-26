'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import { reportsApi, coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { Course } from '@/types/course.types';
import type { TeacherSessionSummary, SessionAttendanceReport } from '@/types/report.types';
import type {
  SessionSummary,
  SessionFilters,
  SessionStatsSummary,
  SessionDetail,
  SessionRecord,
} from '../types';
import { defaultFilters } from '../types';

interface UseSessionHistoryResult {
  // Data
  readonly sessions: readonly SessionSummary[];
  readonly courses: readonly Course[];
  readonly stats: SessionStatsSummary;

  // Filters
  readonly filters: SessionFilters;
  readonly setFilters: (filters: SessionFilters) => void;
  readonly resetFilters: () => void;

  // Pagination
  readonly currentPage: number;
  readonly setCurrentPage: (page: number) => void;
  readonly totalPages: number;
  readonly pageSize: number;

  // Loading states
  readonly isLoading: boolean;
  readonly isLoadingDetail: boolean;
  readonly error: string | null;

  // Actions
  readonly refetch: () => void;

  // Detail modal
  readonly selectedSession: SessionDetail | null;
  readonly isDetailModalOpen: boolean;
  readonly openDetailModal: (sessionId: string) => void;
  readonly closeDetailModal: () => void;
}

const PAGE_SIZE = 10;

export function useSessionHistory(teacherId: number | undefined): UseSessionHistoryResult {
  const queryClient = useQueryClient();

  // Local state for filters and pagination
  const [filters, setFilters] = useState<SessionFilters>(defaultFilters);
  const [currentPage, setCurrentPage] = useState(1);

  // Detail modal state
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // React Query - Courses (for filter dropdown AND per-course session fetching)
  const {
    data: courses = [],
    isLoading: coursesLoading,
  } = useQuery({
    queryKey: ['teacher-courses', teacherId],
    queryFn: () => coursesApi.getByTeacher(teacherId!),
    enabled: !!teacherId,
    staleTime: 60000,
  });

  // Fetch sessions for each course via reports API (real attendance data)
  const sessionQueries = useQueries({
    queries: courses.map((course) => ({
      queryKey: ['teacher-course-sessions', teacherId, course.id],
      queryFn: () => reportsApi.getTeacherCourseSessions(teacherId!, course.id),
      enabled: !!teacherId && courses.length > 0,
      staleTime: 30000,
    })),
  });

  const sessionsLoading = sessionQueries.some(q => q.isLoading);
  const sessionsError = sessionQueries.find(q => q.error)?.error ?? null;

  // React Query - Session Detail (only when a session is selected)
  const {
    data: sessionDetailData,
    isLoading: isLoadingDetail,
  } = useQuery<SessionAttendanceReport | null>({
    queryKey: ['session-attendance-detail', selectedSessionId],
    queryFn: async () => {
      if (!selectedSessionId) return null;
      const numericId = Number.parseInt(selectedSessionId, 10);
      if (Number.isNaN(numericId)) return null;
      return reportsApi.getAdminSessionAttendanceDetails(numericId);
    },
    enabled: !!selectedSessionId && isDetailModalOpen,
    staleTime: 30000,
  });

  // Transform TeacherSessionSummary to SessionSummary with real attendance data
  const sessions = useMemo<SessionSummary[]>(() => {
    const allSessions: SessionSummary[] = [];

    sessionQueries.forEach((query, index) => {
      if (!query.data) return;
      const course = courses[index];
      if (!course) return;

      query.data.forEach((s: TeacherSessionSummary) => {
        const absentCount = s.enrolledStudentsCount - s.attendedStudentsCount;
        const attendanceRate = s.enrolledStudentsCount > 0
          ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100
          : 0;

        // Build full datetime strings for date parsing
        const dateStr = s.sessionDate?.split('T')[0] || '';
        const startDateTime = s.attendanceStartTime
          || (dateStr && s.startTime ? `${dateStr}T${s.startTime}:00` : s.sessionDate);
        const endDateTime = s.attendanceEndTime
          || (dateStr && s.endTime ? `${dateStr}T${s.endTime}:00` : '');

        allSessions.push({
          id: String(s.sessionId),
          courseId: course.id,
          courseName: s.courseName || course.courseName,
          courseCode: s.courseCode || course.courseCode,
          classroomName: s.classroomName || 'Bilinmiyor',
          sessionType: (s.examType || (s.sessionType === 'Practical' ? 'Practical' : 'Theoretical')) as SessionSummary['sessionType'],
          examSessionId: s.examSessionId,
          examType: s.examType,
          startTime: startDateTime,
          endTime: endDateTime,
          totalStudents: s.enrolledStudentsCount,
          presentCount: s.attendedStudentsCount,
          absentCount,
          attendanceRate,
          status: s.isCompleted ? 'Completed' : 'Active',
        });
      });
    });

    return allSessions;
  }, [sessionQueries, courses]);

  // Client-side filtering
  const filteredSessions = useMemo(() => {
    let result = [...sessions];

    // Filter by courseId
    if (filters.courseId) {
      result = result.filter(s => s.courseId === filters.courseId);
    }

    // Filter by session type
    if (filters.sessionType !== 'all') {
      result = result.filter(s => s.sessionType === filters.sessionType);
    }

    // Filter by status
    if (filters.status !== 'all') {
      result = result.filter(s => s.status === filters.status);
    }

    // Filter by date range
    if (filters.startDate) {
      const startMs = new Date(filters.startDate).getTime();
      result = result.filter(s => new Date(s.startTime).getTime() >= startMs);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      const endMs = end.getTime();
      result = result.filter(s => new Date(s.startTime).getTime() <= endMs);
    }

    // Sort by date (newest first)
    result.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

    return result;
  }, [sessions, filters]);

  // Calculate stats from real data
  const stats = useMemo<SessionStatsSummary>(() => {
    const completedSessions = filteredSessions.filter(s => s.status === 'Completed');
    const totalAttendanceRate = completedSessions.reduce((sum, s) => sum + s.attendanceRate, 0);
    const totalAttended = filteredSessions.reduce((sum, s) => sum + s.presentCount, 0);

    return {
      totalSessions: filteredSessions.length,
      completedSessions: completedSessions.length,
      averageAttendanceRate: completedSessions.length > 0
        ? totalAttendanceRate / completedSessions.length
        : 0,
      totalStudentsAttended: totalAttended,
    };
  }, [filteredSessions]);

  // Pagination
  const totalPages = Math.ceil(filteredSessions.length / PAGE_SIZE);
  const paginatedSessions = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredSessions.slice(start, start + PAGE_SIZE);
  }, [filteredSessions, currentPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  // Reset filters
  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  // Build selected session detail from records
  const selectedSession = useMemo<SessionDetail | null>(() => {
    if (!selectedSessionId || !sessionDetailData) return null;

    const sessionSummary = filteredSessions.find(s => s.id === selectedSessionId);
    if (!sessionSummary) return null;

    const records: SessionRecord[] = (sessionDetailData.studentAttendances || []).map((r) => {
      let attendanceStatus: 'Present' | 'Absent' | 'Excused' = 'Absent';
      if (r.isPresent) {
        attendanceStatus = 'Present';
      } else if (r.isExcused) {
        attendanceStatus = 'Excused';
      }

      return {
        studentId: r.studentId,
        studentNumber: r.studentNumber ?? '',
        fullName: r.studentName ?? '',
        status: attendanceStatus,
        attendanceTime: r.attendanceTime,
        deviceInfo: undefined,
      };
    });

    return {
      ...sessionSummary,
      records,
    };
  }, [selectedSessionId, sessionDetailData, filteredSessions]);

  // Open detail modal
  const openDetailModal = useCallback((sessionId: string) => {
    setSelectedSessionId(sessionId);
    setIsDetailModalOpen(true);
  }, []);

  // Close detail modal
  const closeDetailModal = useCallback(() => {
    setIsDetailModalOpen(false);
    setSelectedSessionId(null);
  }, []);

  // Refetch all session data
  const handleRefetch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['teacher-course-sessions', teacherId] });
  }, [queryClient, teacherId]);

  // Error handling
  const error = sessionsError
    ? handleApiError(sessionsError, {
        showToast: false,
        defaultMessage: 'Oturumlar yüklenemedi',
      })
    : null;

  const isLoading = sessionsLoading || coursesLoading;

  return {
    sessions: paginatedSessions,
    courses,
    stats,
    filters,
    setFilters,
    resetFilters,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    isLoading,
    isLoadingDetail,
    error,
    refetch: handleRefetch,
    selectedSession,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
  };
}
