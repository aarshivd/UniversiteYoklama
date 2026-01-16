import { useState, useEffect, useCallback, useMemo } from 'react';
import { reportsApi } from '@/services/api';
import type { StudentAttendanceReport, StudentCourseReport } from '@/types/report.types';
import type { ReportSummary, CourseComparisonData } from '../types';

interface UseStudentReportsResult {
  report: StudentAttendanceReport | null;
  courseReports: StudentCourseReport[];
  summary: ReportSummary;
  comparisonData: CourseComparisonData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useStudentReports(studentId: number | undefined): UseStudentReportsResult {
  const [report, setReport] = useState<StudentAttendanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!studentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const data = await reportsApi.getStudentAllCoursesReport(studentId);
      setReport(data);
    } catch (err) {
      console.error('Error fetching student report:', err);
      setError('Raporlar yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  // Extract course reports
  const courseReports = useMemo(() => {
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
      totalCourses: report.totalCourses,
      overallAttendanceRate: report.overallAttendanceRate,
      riskCourses: riskCourses,
      healthyCourses: report.totalCourses - riskCourses,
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

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    report,
    courseReports,
    summary,
    comparisonData,
    isLoading,
    error,
    refetch: fetchData,
  };
}
