import { useState, useEffect, useCallback, useMemo } from 'react';
import { reportsApi, coursesApi } from '@/services/api';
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
  summary: ReportSummary;
  courseReports: CourseReportData[];
  comparisonData: CourseComparisonData[];
  trendData: TrendData[];
  riskData: RiskData[];
  courses: Course[];

  // Filters
  filters: ReportFilters;
  setFilters: (filters: ReportFilters) => void;

  // Loading states
  isLoading: boolean;
  error: string | null;

  // Actions
  refetch: () => Promise<void>;
}

export function useTeacherReports(teacherId: number | undefined): UseTeacherReportsResult {
  // State
  const [courseReports, setCourseReports] = useState<CourseReportData[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch report data
  const fetchReports = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Fetch all courses report
      const data = await reportsApi.getTeacherAllCoursesReport(teacherId);

      // Transform to CourseReportData format
      const transformed: CourseReportData[] = (data?.courseReports || []).map((report: any) => ({
        courseId: report.courseId,
        courseCode: report.courseCode,
        courseName: report.courseName,
        studentCount: report.totalStudents || 0,
        totalSessions: report.totalSessions || 0,
        theoreticalSessions: report.theoreticalSessions || 0,
        practicalSessions: report.practicalSessions || 0,
        averageAttendanceRate: report.averageAttendanceRate || 0,
        theoreticalAttendanceRate: report.theoreticalAttendanceRate || 0,
        practicalAttendanceRate: report.practicalAttendanceRate || 0,
        studentsAtRisk: report.studentsAtRisk || 0,
        trend: report.trend || 'Stable',
      }));

      setCourseReports(transformed);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError('Raporlar yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [teacherId]);

  // Fetch courses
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
    fetchReports();
    fetchCourses();
  }, [fetchReports, fetchCourses]);

  // Calculate summary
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

  // Mock trend data (would come from API in real implementation)
  const trendData = useMemo<TrendData[]>(() => {
    const months = ['Eylül', 'Ekim', 'Kasım', 'Aralık', 'Ocak'];
    return months.map((month, index) => ({
      month,
      attendanceRate: 70 + Math.random() * 20,
      sessions: 10 + index * 2,
    }));
  }, []);

  // Prepare risk data
  const riskData = useMemo<RiskData[]>(() => {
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
  }, [courseReports]);

  // Filter course reports
  const filteredCourseReports = useMemo(() => {
    if (filters.courseId === null) {
      return courseReports;
    }
    return courseReports.filter(c => c.courseId === filters.courseId);
  }, [courseReports, filters.courseId]);

  return {
    summary,
    courseReports: filteredCourseReports,
    comparisonData,
    trendData,
    riskData,
    courses,
    filters,
    setFilters,
    isLoading,
    error,
    refetch: fetchReports,
  };
}
