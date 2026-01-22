'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { scheduleApi, attendanceApi, coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { Course } from '@/types/course.types';
import type { ExpandedSession } from '@/types/schedule.types';
import type { AttendanceRecord } from '@/types/attendance.types';
import type {
  SessionSummary,
  SessionFilters,
  SessionStatsSummary,
  SessionDetail,
  SessionRecord,
  SessionStatus,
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
  // Local state for filters and pagination
  const [filters, setFilters] = useState<SessionFilters>(defaultFilters);
  const [currentPage, setCurrentPage] = useState(1);

  // Detail modal state
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // React Query - Sessions
  const {
    data: rawSessions = [],
    isLoading: sessionsLoading,
    error: sessionsError,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['teacher-sessions', teacherId, filters.startDate, filters.endDate],
    queryFn: () => scheduleApi.getTeacherSessions(
      teacherId!,
      filters.startDate ?? undefined,
      filters.endDate ?? undefined
    ),
    enabled: !!teacherId,
    staleTime: 30000,
  });

  // React Query - Courses (for filter dropdown)
  const {
    data: courses = [],
    isLoading: coursesLoading,
  } = useQuery({
    queryKey: ['teacher-courses', teacherId],
    queryFn: () => coursesApi.getByTeacher(teacherId!),
    enabled: !!teacherId,
    staleTime: 60000,
  });

  // React Query - Session Detail Records (only when a session is selected)
  const {
    data: sessionRecords,
    isLoading: isLoadingDetail,
  } = useQuery({
    queryKey: ['session-records', selectedSessionId],
    queryFn: async () => {
      if (!selectedSessionId) return [];
      // Extract numeric ID from the session ID format (e.g., "template_123_2026-01-22" -> 123)
      const numericId = extractNumericId(selectedSessionId);
      if (!numericId) return [];
      return attendanceApi.getSessionRecords(numericId);
    },
    enabled: !!selectedSessionId && isDetailModalOpen,
    staleTime: 30000,
  });

  // Transform ExpandedSession to SessionSummary
  const sessions = useMemo<SessionSummary[]>(() => {
    return rawSessions.map((session: ExpandedSession) => {
      // Determine session status based on time flags
      const status: SessionStatus = session.isCurrentlyActive || session.isUpcoming
        ? 'Active'
        : 'Completed';

      return {
        id: session.id,
        courseId: session.courseId,
        courseName: session.courseName ?? '',
        courseCode: session.courseCode ?? '',
        classroomName: session.classroomName ?? 'Bilinmiyor',
        sessionType: session.sessionType === 'Practical' ? 'Practical' : 'Theoretical',
        startTime: session.startDateTime ?? session.date,
        endTime: session.endDateTime ?? '',
        // These fields are populated from backend when available
        totalStudents: 0, // Will be populated when attendance data is available
        presentCount: 0,
        absentCount: 0,
        attendanceRate: 0,
        status,
      };
    });
  }, [rawSessions]);

  // Client-side filtering (for sessionType and status filters)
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

    // Sort by date (newest first)
    result.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

    return result;
  }, [sessions, filters]);

  // Calculate stats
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
    if (!selectedSessionId || !sessionRecords) return null;

    const sessionSummary = filteredSessions.find(s => s.id === selectedSessionId);
    if (!sessionSummary) return null;

    const records: SessionRecord[] = (sessionRecords || []).map((r: AttendanceRecord) => {
      // Determine attendance status
      let attendanceStatus: 'Present' | 'Absent' | 'Late' | 'Excused' = 'Absent';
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
        attendanceTime: r.timestamp,
        deviceInfo: undefined,
      };
    });

    return {
      ...sessionSummary,
      records,
    };
  }, [selectedSessionId, sessionRecords, filteredSessions]);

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

  // Error handling with handleApiError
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
    refetch: () => { refetchSessions(); },
    selectedSession,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
  };
}

// Helper function to extract numeric ID from session ID format
function extractNumericId(sessionId: string): number | null {
  // Format: "template_{id}_{date}" or "single_{id}"
  const parts = sessionId.split('_');
  const secondPart = parts[1];
  if (secondPart !== undefined) {
    const numericPart = Number.parseInt(secondPart, 10);
    if (!Number.isNaN(numericPart)) {
      return numericPart;
    }
  }
  // Try parsing the whole string as a number
  const parsed = Number.parseInt(sessionId, 10);
  return Number.isNaN(parsed) ? null : parsed;
}
