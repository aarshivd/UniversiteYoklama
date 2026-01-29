import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { StudentAttendanceReport, StudentCourseReport } from '@/types/report.types';
import type { ReportSummary, CourseComparisonData } from '../types';

interface UseStudentReportsResult {
  report: StudentAttendanceReport | null;
  courseReports: StudentCourseReport[];
  summary: ReportSummary;
  comparisonData: CourseComparisonData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useStudentReports(studentId: number | undefined): UseStudentReportsResult {
  // React Query ile veri çekme
  const {
    data: report = null,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['student-reports', studentId],
    queryFn: () => reportsApi.getStudentAllCoursesReport(studentId!),
    enabled: !!studentId,
    staleTime: 30000,
  });

  // Extract course reports
  const courseReports = useMemo<StudentCourseReport[]>(() => {
    return report?.courseReports || [];
  }, [report]);

  // Calculate summary
  const summary = useMemo<ReportSummary>(() => {
    if (!report) {
      return {
        totalCourses: 0,
        overallAttendanceRate: 0,
        riskCourses: 0,
        healthyCourses: 0,
      };
    }

    const riskCourses = courseReports.filter(c => c.isAtRisk).length;

    return {
      totalCourses: report.totalCourses ?? 0,
      overallAttendanceRate: report.overallAttendanceRate ?? 0,
      riskCourses: riskCourses,
      healthyCourses: (report.totalCourses ?? 0) - riskCourses,
    };
  }, [report, courseReports]);

  // Prepare comparison data for charts
  const comparisonData = useMemo<CourseComparisonData[]>(() => {
    return courseReports.map(course => ({
      courseCode: course.courseCode,
      courseName: course.courseName,
      theoretical: course.theoreticalAttendanceRate,
      practical: course.practicalAttendanceRate,
    }));
  }, [courseReports]);

  // Error handling with handleApiError
  const error = queryError
    ? handleApiError(queryError, { showToast: false, defaultMessage: 'Raporlar yüklenemedi' })
    : null;

  return {
    report,
    courseReports,
    summary,
    comparisonData,
    isLoading,
    error,
    refetch: () => void refetch(),
  };
}
