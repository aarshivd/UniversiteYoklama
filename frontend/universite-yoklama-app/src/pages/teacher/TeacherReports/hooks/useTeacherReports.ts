import { useState, useCallback, useMemo } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { reportsApi, coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { Course } from '@/types/course.types';
import type {
  ReportSummary,
  CourseReportData,
  CourseComparisonData,
  TrendData,
  RiskData,
  ReportFilters,
} from '../types';
import { defaultFilters } from '../types';

/** Period seçimine göre tarih aralığı hesapla */
function getDateRangeFromPeriod(period: ReportFilters['period']): { startDate?: string; endDate?: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];

  switch (period) {
    case 'week': {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return { startDate: fmt(weekAgo), endDate: fmt(now) };
    }
    case 'month': {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: fmt(monthStart), endDate: fmt(now) };
    }
    case 'year': {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      return { startDate: fmt(yearStart), endDate: fmt(now) };
    }
    case 'semester':
    default:
      return {};
  }
}

interface UseTeacherReportsResult {
  // Data
  readonly summary: ReportSummary;
  readonly courseReports: readonly CourseReportData[];
  readonly comparisonData: readonly CourseComparisonData[];
  readonly trendData: readonly TrendData[];
  readonly riskData: readonly RiskData[];
  readonly courses: readonly Course[];

  // Filters
  readonly filters: ReportFilters;
  readonly setFilters: (filters: ReportFilters) => void;

  // Semester
  readonly selectedSemesterId: number | null;
  readonly setSelectedSemesterId: (id: number | null) => void;

  // Loading states
  readonly isLoading: boolean;
  readonly error: string | null;

  // Actions
  readonly refetch: () => void;
}

export function useTeacherReports(teacherId: number | undefined): UseTeacherReportsResult {
  // Local state for filters
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);

  // Dönem seçimi
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  // Build filter with semester + period date range
  const reportFilter = useMemo(() => {
    const dateRange = getDateRangeFromPeriod(filters.period);
    return {
      semesterId: filters.period === 'semester' ? (selectedSemesterId ?? undefined) : undefined,
      ...dateRange,
    };
  }, [selectedSemesterId, filters.period]);

  // Fetch courses report data with React Query
  const {
    data: detailedCoursesData,
    isLoading: isReportsLoading,
    error: reportsError,
    refetch: refetchReports,
  } = useQuery({
    queryKey: ['teacher-all-courses-report', teacherId, selectedSemesterId, filters.period],
    queryFn: () => reportsApi.getTeacherAllCoursesReport(teacherId!, reportFilter),
    enabled: !!teacherId,
    staleTime: 60000, // 1 minute
  });

  // Fetch risk summary with React Query (for actual warning/critical counts)
  const {
    data: riskSummaryData,
  } = useQuery({
    queryKey: ['teacher-risk-summary', teacherId, selectedSemesterId, filters.period],
    queryFn: () => reportsApi.getTeacherRiskSummary(teacherId!, reportFilter),
    enabled: !!teacherId,
    staleTime: 60000, // 1 minute
  });

  // Fetch courses with React Query
  const {
    data: coursesData,
    isLoading: isCoursesLoading,
  } = useQuery({
    queryKey: ['teacher-courses', teacherId],
    queryFn: () => coursesApi.getByTeacher(teacherId!),
    enabled: !!teacherId,
    staleTime: 300000, // 5 minutes
  });

  // Transform detailed courses data to CourseReportData format
  const courseReports = useMemo<CourseReportData[]>(() => {
    if (!detailedCoursesData || detailedCoursesData.length === 0) return [];

    return detailedCoursesData.map((report) => ({
      courseId: report.courseId,
      courseCode: report.courseCode,
      courseName: report.courseName,
      studentCount: report.totalStudents || 0,
      totalSessions: report.totalSessions || 0,
      theoreticalSessions: report.totalTheoreticalSessions || 0,
      practicalSessions: report.totalPracticalSessions || 0,
      averageAttendanceRate: report.averageAttendanceRate || 0,
      theoreticalAttendanceRate: report.theoreticalAttendanceRate || 0,
      practicalAttendanceRate: report.practicalAttendanceRate || 0,
      studentsAtRisk: report.studentsAtRisk || 0,
      trend: 'Stable' as const,
    }));
  }, [detailedCoursesData]);

  // Calculate summary from course reports
  const summary = useMemo<ReportSummary>(() => {
    const totalStudents = courseReports.reduce((sum, c) => sum + c.studentCount, 0);
    const totalSessions = courseReports.reduce((sum, c) => sum + c.totalSessions, 0);
    const totalAtRisk = courseReports.reduce((sum, c) => sum + c.studentsAtRisk, 0);
    const avgRate = courseReports.length > 0
      ? courseReports.reduce((sum, c) => sum + c.averageAttendanceRate, 0) / courseReports.length
      : 0;

    return {
      totalCourses: courseReports.length,
      totalStudents,
      totalSessions,
      averageAttendanceRate: avgRate,
      coursesAtRisk: courseReports.filter(c => c.studentsAtRisk > 0).length,
      studentsAtRisk: totalAtRisk,
    };
  }, [courseReports]);

  // Prepare comparison data for charts
  const comparisonData = useMemo<CourseComparisonData[]>(() => {
    return courseReports.map(course => ({
      courseCode: course.courseCode,
      courseName: course.courseName,
      theoretical: course.theoreticalAttendanceRate,
      practical: course.practicalAttendanceRate,
      average: course.averageAttendanceRate,
    }));
  }, [courseReports]);

  // Fetch per-course sessions for trend calculation
  const sessionQueries = useQueries({
    queries: (detailedCoursesData || []).map((course) => ({
      queryKey: ['teacher-course-sessions-trend', teacherId, course.courseId, selectedSemesterId],
      queryFn: () => reportsApi.getTeacherCourseSessions(teacherId!, course.courseId),
      enabled: !!teacherId && !!detailedCoursesData?.length,
      staleTime: 120000,
    })),
  });

  // Build trend data from real sessions grouped by month
  const trendData = useMemo<TrendData[]>(() => {
    const allSessions = sessionQueries.flatMap(q => q.data || []);
    if (allSessions.length === 0) return [];

    // Group by year-month
    const monthMap = new Map<string, { total: number; attended: number; sessions: number; sortKey: string }>();

    allSessions.forEach(s => {
      if (!s.sessionDate) return;
      const date = new Date(s.sessionDate);
      const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = date.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });

      const existing = monthMap.get(sortKey) || { total: 0, attended: 0, sessions: 0, sortKey };
      existing.total += s.enrolledStudentsCount;
      existing.attended += s.attendedStudentsCount;
      existing.sessions += 1;
      monthMap.set(sortKey, { ...existing, sortKey });
    });

    return Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([sortKey, data]) => {
        const [year, month] = sortKey.split('-');
        const date = new Date(Number(year), Number(month) - 1);
        return {
          month: date.toLocaleString('tr-TR', { month: 'long' }),
          attendanceRate: data.total > 0 ? (data.attended / data.total) * 100 : 0,
          sessions: data.sessions,
        };
      });
  }, [sessionQueries]);

  // Prepare risk data - use actual API data when available, fallback to course reports
  const riskData = useMemo<RiskData[]>(() => {
    // If we have risk summary data from API, use it (backend sends courseRisks)
    const riskCourses = riskSummaryData?.courseRisks ?? riskSummaryData?.courseRiskSummaries;
    if (riskCourses && riskCourses.length > 0) {
      return riskCourses
        .filter((c) => (c.studentsAtRisk || 0) > 0)
        .map((course) => ({
          courseCode: course.courseCode,
          courseName: course.courseName,
          warningCount: ('highCount' in course ? course.highCount : 0) || 0,
          criticalCount: ('criticalCount' in course ? course.criticalCount : course.studentsAtCriticalRisk) || 0,
          totalAtRisk: course.studentsAtRisk || 0,
        }))
        .sort((a, b) => b.totalAtRisk - a.totalAtRisk);
    }

    // Fallback: derive from course reports
    return courseReports
      .filter(c => c.studentsAtRisk > 0)
      .map(course => ({
        courseCode: course.courseCode,
        courseName: course.courseName,
        warningCount: Math.floor(course.studentsAtRisk * 0.6),
        criticalCount: Math.ceil(course.studentsAtRisk * 0.4),
        totalAtRisk: course.studentsAtRisk,
      }))
      .sort((a, b) => b.totalAtRisk - a.totalAtRisk);
  }, [courseReports, riskSummaryData]);

  // Filter course reports by selected course
  const filteredCourseReports = useMemo(() => {
    if (filters.courseId === null) {
      return courseReports;
    }
    return courseReports.filter(c => c.courseId === filters.courseId);
  }, [courseReports, filters.courseId]);

  // Combined loading state
  const isLoading = isReportsLoading || isCoursesLoading;

  // Error handling
  const error = useMemo(() => {
    if (reportsError) {
      return handleApiError(reportsError, {
        showToast: false,
        defaultMessage: 'Raporlar yüklenemedi',
      });
    }
    return null;
  }, [reportsError]);

  // Refetch function
  const handleRefetch = useCallback(() => {
    void refetchReports();
  }, [refetchReports]);

  return {
    summary,
    courseReports: filteredCourseReports,
    comparisonData,
    trendData,
    riskData,
    courses: coursesData ?? [],
    filters,
    setFilters,
    selectedSemesterId,
    setSelectedSemesterId,
    isLoading,
    error,
    refetch: handleRefetch,
  };
}
