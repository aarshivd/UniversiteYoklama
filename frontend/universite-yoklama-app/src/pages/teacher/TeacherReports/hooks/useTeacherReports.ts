import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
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

  // Loading states
  readonly isLoading: boolean;
  readonly error: string | null;

  // Actions
  readonly refetch: () => void;
}

export function useTeacherReports(teacherId: number | undefined): UseTeacherReportsResult {
  // Local state for filters
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);

  // Fetch detailed courses data with React Query
  const {
    data: detailedCoursesData,
    isLoading: isReportsLoading,
    error: reportsError,
    refetch: refetchReports,
  } = useQuery({
    queryKey: ['teacher-detailed-courses', teacherId],
    queryFn: () => reportsApi.getTeacherDetailedCourses(teacherId!),
    enabled: !!teacherId,
    staleTime: 60000, // 1 minute
  });

  // Fetch risk summary with React Query (for actual warning/critical counts)
  const {
    data: riskSummaryData,
  } = useQuery({
    queryKey: ['teacher-risk-summary', teacherId],
    queryFn: () => reportsApi.getTeacherRiskSummary(teacherId!),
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
      theoreticalSessions: report.theoreticalSessions || 0,
      practicalSessions: report.practicalSessions || 0,
      averageAttendanceRate: report.overallAttendanceRate || 0,
      theoreticalAttendanceRate: report.theoreticalAttendanceRate || 0,
      practicalAttendanceRate: report.practicalAttendanceRate || 0,
      studentsAtRisk: report.studentsAtRisk || 0,
      trend: 'Stable' as const, // Default - backend doesn't provide trend for this endpoint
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

  // TODO: Replace with actual API call when trend endpoint is available
  // Mock trend data - backend'de trend endpoint'i olmadığı için mock kullanılıyor
  const trendData = useMemo<TrendData[]>(() => {
    const months = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak'];
    return months.map((month, index) => ({
      month,
      attendanceRate: 70 + Math.random() * 20,
      sessions: 10 + index * 2,
    }));
  }, []);

  // Prepare risk data - use actual API data when available, fallback to course reports
  const riskData = useMemo<RiskData[]>(() => {
    // If we have risk summary data from API, use it
    if (riskSummaryData?.courseRiskSummaries && riskSummaryData.courseRiskSummaries.length > 0) {
      return riskSummaryData.courseRiskSummaries
        .filter((c) => (c.studentsAtRisk || 0) > 0)
        .map((course) => ({
          courseCode: course.courseCode,
          courseName: course.courseName,
          warningCount: course.highCount || 0,
          criticalCount: course.criticalCount || 0,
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
    isLoading,
    error,
    refetch: handleRefetch,
  };
}
