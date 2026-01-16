import { useState, useEffect, useCallback, useMemo } from 'react';
import { scheduleApi, attendanceApi, coursesApi } from '@/services/api';
import type { Course } from '@/types/course.types';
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
  sessions: SessionSummary[];
  courses: Course[];
  stats: SessionStatsSummary;

  // Filters
  filters: SessionFilters;
  setFilters: (filters: SessionFilters) => void;
  resetFilters: () => void;

  // Pagination
  currentPage: number;
  setCurrentPage: (page: number) => void;
  totalPages: number;
  pageSize: number;

  // Loading states
  isLoading: boolean;
  isLoadingDetail: boolean;
  error: string | null;

  // Actions
  refetch: () => Promise<void>;

  // Detail modal
  selectedSession: SessionDetail | null;
  isDetailModalOpen: boolean;
  openDetailModal: (sessionId: number) => Promise<void>;
  closeDetailModal: () => void;
}

const PAGE_SIZE = 10;

export function useSessionHistory(teacherId: number | undefined): UseSessionHistoryResult {
  // State
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filters, setFilters] = useState<SessionFilters>(defaultFilters);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detail modal state
  const [selectedSession, setSelectedSession] = useState<SessionDetail | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Fetch sessions
  const fetchSessions = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError(null);

      const params: any = {};

      if (filters.startDate) {
        params.startDate = filters.startDate;
      }
      if (filters.endDate) {
        params.endDate = filters.endDate;
      }
      if (filters.courseId) {
        params.courseId = filters.courseId;
      }

      const data = await scheduleApi.getTeacherSessions(teacherId, params);

      // Transform to SessionSummary format
      const transformed: SessionSummary[] = (data || []).map((session: any) => ({
        id: session.id,
        courseId: session.courseId,
        courseName: session.courseName,
        courseCode: session.courseCode,
        classroomName: session.classroomName || 'Bilinmiyor',
        sessionType: session.sessionType || 'Theoretical',
        startTime: session.startTime,
        endTime: session.endTime,
        totalStudents: session.totalStudents || 0,
        presentCount: session.presentCount || 0,
        absentCount: (session.totalStudents || 0) - (session.presentCount || 0),
        attendanceRate: session.totalStudents > 0
          ? ((session.presentCount || 0) / session.totalStudents) * 100
          : 0,
        status: session.isActive ? 'Active' : (session.endTime ? 'Completed' : 'Cancelled'),
      }));

      setSessions(transformed);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      setError('Oturumlar yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [teacherId, filters]);

  // Fetch courses for filter dropdown
  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;

    try {
      const data = await coursesApi.getByTeacher(teacherId);
      setCourses(data);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  }, [teacherId]);

  // Initial fetch
  useEffect(() => {
    fetchSessions();
    fetchCourses();
  }, [fetchSessions, fetchCourses]);

  // Filter sessions (client-side for remaining filters)
  const filteredSessions = useMemo(() => {
    let result = [...sessions];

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

  // Open detail modal
  const openDetailModal = useCallback(async (sessionId: number) => {
    try {
      setIsLoadingDetail(true);

      // Find session from list
      const sessionSummary = sessions.find(s => s.id === sessionId);
      if (!sessionSummary) {
        throw new Error('Oturum bulunamadı');
      }

      // Fetch attendance records
      const records = await attendanceApi.getSessionRecords(sessionId);

      const detail: SessionDetail = {
        ...sessionSummary,
        records: (records || []).map((r: any) => ({
          studentId: r.studentId,
          studentNumber: r.studentNumber,
          fullName: r.fullName || r.studentName,
          status: r.status,
          attendanceTime: r.attendanceTime,
          deviceInfo: r.deviceInfo,
        })),
      };

      setSelectedSession(detail);
      setIsDetailModalOpen(true);
    } catch (err) {
      console.error('Error fetching session detail:', err);
    } finally {
      setIsLoadingDetail(false);
    }
  }, [sessions]);

  // Close detail modal
  const closeDetailModal = useCallback(() => {
    setIsDetailModalOpen(false);
    setSelectedSession(null);
  }, []);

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
    refetch: fetchSessions,
    selectedSession,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
  };
}
