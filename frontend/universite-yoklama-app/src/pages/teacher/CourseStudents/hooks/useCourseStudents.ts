import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { coursesApi, attendanceApi } from '@/services/api';
import type { Course } from '@/types/course.types';
import type { StudentAttendance } from '@/types/attendance.types';
import type {
  CourseStudent,
  StudentFilters,
  StudentStatsSummary,
  StudentDetail,
  StudentAttendanceStatus,
  StudentAttendanceRecord,
} from '../types';
import { defaultFilters, getStatusFromRate } from '../types';

// API response interface for type safety
interface CourseStudentApiResponse {
  studentId?: number;
  id?: number;
  studentNumber: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  departmentName?: string;
  totalSessions?: number;
  attendedSessions?: number;
  absenceCount?: number;
  theoreticalAbsences?: number;
  practicalAbsences?: number;
  isAtRisk?: boolean;
  lastAttendance?: string;
}

// Helper function to map attendance status
function mapAttendanceStatus(
  status: string,
  isPresent: boolean,
  isExcused: boolean
): 'Present' | 'Absent' | 'Late' | 'Excused' {
  if (isExcused) return 'Excused';
  if (status.toLowerCase().includes('late') || status.toLowerCase().includes('geç')) return 'Late';
  if (isPresent) return 'Present';
  return 'Absent';
}

interface UseCourseStudentsResult {
  // Data
  courses: Course[];
  students: CourseStudent[];
  selectedCourseId: number | null;
  stats: StudentStatsSummary;

  // Filters
  filters: StudentFilters;
  setFilters: (filters: StudentFilters) => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: 'all' | StudentAttendanceStatus) => void;
  resetFilters: () => void;

  // Actions
  selectCourse: (courseId: number) => void;

  // Loading states
  isLoadingCourses: boolean;
  isLoadingStudents: boolean;
  isLoadingDetail: boolean;
  error: string | null;

  // Detail modal
  selectedStudent: StudentDetail | null;
  isDetailModalOpen: boolean;
  openDetailModal: (studentId: number) => Promise<void>;
  closeDetailModal: () => void;

  // Refetch
  refetch: () => Promise<void>;
}

export function useCourseStudents(teacherId: number | undefined): UseCourseStudentsResult {
  const [searchParams, setSearchParams] = useSearchParams();

  // State
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<CourseStudent[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [filters, setFilters] = useState<StudentFilters>(defaultFilters);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detail modal state
  const [selectedStudent, setSelectedStudent] = useState<StudentDetail | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Fetch courses
  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoadingCourses(true);
      const data = await coursesApi.getByTeacher(teacherId);
      setCourses(data);

      // Check for URL param
      const courseIdParam = searchParams.get('courseId');
      if (courseIdParam) {
        const courseId = parseInt(courseIdParam, 10);
        if (!isNaN(courseId) && data.some((c: Course) => c.id === courseId)) {
          setSelectedCourseId(courseId);
        }
      } else if (data.length > 0 && data[0]) {
        setSelectedCourseId(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching courses:', err);
      setError('Dersler yüklenemedi');
    } finally {
      setIsLoadingCourses(false);
    }
  }, [teacherId, searchParams]);

  // Fetch students for selected course
  const fetchStudents = useCallback(async () => {
    if (!selectedCourseId) return;

    try {
      setIsLoadingStudents(true);
      setError(null);

      const data = await coursesApi.getStudents(selectedCourseId);

      // Transform to CourseStudent format
      const transformed: CourseStudent[] = (data || []).map((student: CourseStudentApiResponse) => {
        const totalSessions = student.totalSessions ?? 0;
        const attendedSessions = student.attendedSessions ?? 0;
        const attendanceRate = totalSessions > 0
          ? (attendedSessions / totalSessions) * 100
          : 100;

        return {
          studentId: student.studentId ?? student.id ?? 0,
          studentNumber: student.studentNumber,
          fullName: student.fullName ?? `${student.firstName ?? ''} ${student.lastName ?? ''}`.trim(),
          email: student.email,
          departmentName: student.departmentName,
          totalSessions,
          attendedSessions,
          absenceCount: student.absenceCount ?? 0,
          attendanceRate,
          theoreticalAbsences: student.theoreticalAbsences ?? 0,
          practicalAbsences: student.practicalAbsences ?? 0,
          status: getStatusFromRate(attendanceRate),
          isAtRisk: student.isAtRisk ?? attendanceRate < 60,
          lastAttendance: student.lastAttendance,
        };
      });

      setStudents(transformed);
    } catch (err) {
      console.error('Error fetching students:', err);
      setError('Öğrenciler yüklenemedi');
    } finally {
      setIsLoadingStudents(false);
    }
  }, [selectedCourseId]);

  // Initial fetch
  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Fetch students when course changes
  useEffect(() => {
    if (selectedCourseId) {
      fetchStudents();
    }
  }, [selectedCourseId, fetchStudents]);

  // Select course
  const selectCourse = useCallback((courseId: number) => {
    setSelectedCourseId(courseId);
    setSearchParams({ courseId: courseId.toString() });
    setFilters(defaultFilters);
  }, [setSearchParams]);

  // Filter and sort students
  const filteredStudents = useMemo(() => {
    let result = [...students];

    // Search filter
    if (filters.search) {
      const query = filters.search.toLowerCase();
      result = result.filter(s =>
        s.fullName.toLowerCase().includes(query) ||
        s.studentNumber.includes(query)
      );
    }

    // Status filter
    if (filters.status !== 'all') {
      result = result.filter(s => s.status === filters.status);
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'name':
          comparison = a.fullName.localeCompare(b.fullName);
          break;
        case 'studentNumber':
          comparison = a.studentNumber.localeCompare(b.studentNumber);
          break;
        case 'attendanceRate':
          comparison = a.attendanceRate - b.attendanceRate;
          break;
        case 'absenceCount':
          comparison = a.absenceCount - b.absenceCount;
          break;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [students, filters]);

  // Calculate stats
  const stats = useMemo<StudentStatsSummary>(() => {
    const excellent = students.filter(s => s.status === 'Excellent').length;
    const good = students.filter(s => s.status === 'Good').length;
    const warning = students.filter(s => s.status === 'Warning').length;
    const critical = students.filter(s => s.status === 'Critical').length;
    const totalRate = students.reduce((sum, s) => sum + s.attendanceRate, 0);

    return {
      totalStudents: students.length,
      excellent,
      good,
      warning,
      critical,
      averageAttendanceRate: students.length > 0 ? totalRate / students.length : 0,
    };
  }, [students]);

  // Filter setters
  const setSearchQuery = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query }));
  }, []);

  const setStatusFilter = useCallback((status: 'all' | StudentAttendanceStatus) => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  // Open detail modal with attendance history fetch
  const openDetailModal = useCallback(async (studentId: number) => {
    const student = students.find(s => s.studentId === studentId);
    if (!student || !selectedCourseId) return;

    // Show modal immediately with loading state
    setIsLoadingDetail(true);
    setIsDetailModalOpen(true);
    setSelectedStudent({ ...student, attendanceHistory: [] });

    try {
      // Fetch attendance history from API
      const historyData = await attendanceApi.getStudentCourseHistory(studentId, selectedCourseId);

      // Transform StudentAttendance to StudentAttendanceRecord
      const attendanceHistory: StudentAttendanceRecord[] = historyData.map((record: StudentAttendance) => ({
        sessionId: record.sessionId,
        sessionDate: record.sessionDate,
        sessionType: record.sessionType as 'Theoretical' | 'Practical',
        status: mapAttendanceStatus(record.attendanceStatus, record.isPresent, record.isExcused),
        attendanceTime: record.timestamp,
      }));

      // Update detail with fetched history
      setSelectedStudent(prev => prev ? { ...prev, attendanceHistory } : null);
    } catch (err) {
      console.error('Error fetching attendance history:', err);
    } finally {
      setIsLoadingDetail(false);
    }
  }, [students, selectedCourseId]);

  // Close detail modal
  const closeDetailModal = useCallback(() => {
    setIsDetailModalOpen(false);
    setSelectedStudent(null);
  }, []);

  return {
    courses,
    students: filteredStudents,
    selectedCourseId,
    stats,
    filters,
    setFilters,
    setSearchQuery,
    setStatusFilter,
    resetFilters,
    selectCourse,
    isLoadingCourses,
    isLoadingStudents,
    isLoadingDetail,
    error,
    selectedStudent,
    isDetailModalOpen,
    openDetailModal,
    closeDetailModal,
    refetch: fetchStudents,
  };
}
