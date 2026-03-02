import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { StudentCourseReport } from '@/types/report.types';
import type { ReportSummary, CourseComparisonData } from '../types';

interface UseStudentReportsResult {
  courseReports: StudentCourseReport[];
  summary: ReportSummary;
  comparisonData: CourseComparisonData[];
  selectedSemesterId: number | null;
  setSelectedSemesterId: (id: number | null) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useStudentReports(studentId: number | undefined): UseStudentReportsResult {
  // Dönem seçimi
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  // Build filter with semester
  const reportFilter = useMemo(() => ({
    semesterId: selectedSemesterId ?? undefined,
  }), [selectedSemesterId]);

  // React Query — API artık StudentCourseReport[] dönüyor (wrapper değil)
  const {
    data: courseReports = [],
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['student-reports', studentId, selectedSemesterId],
    queryFn: () => reportsApi.getStudentAllCoursesReport(studentId!, reportFilter),
    enabled: !!studentId,
    staleTime: 30000,
  });

  // Özet istatistikleri diziden hesapla
  const summary = useMemo<ReportSummary>(() => {
    const totalCourses = courseReports.length;
    if (totalCourses === 0) {
      return { totalCourses: 0, overallAttendanceRate: 0, riskCourses: 0, healthyCourses: 0, failedCourses: 0 };
    }

    const overallAttendanceRate =
      courseReports.reduce((sum, c) => sum + c.attendancePercentage, 0) / totalCourses;

    const failedCourses = courseReports.filter(c => c.status === 'Devamsız').length;
    const riskCourses = courseReports.filter(
      c => c.status === 'Risk' || c.status === 'Devamsız'
    ).length;

    return {
      totalCourses,
      overallAttendanceRate,
      riskCourses,
      healthyCourses: totalCourses - riskCourses,
      failedCourses,
    };
  }, [courseReports]);

  // Grafik karşılaştırma verisi
  const comparisonData = useMemo<CourseComparisonData[]>(() => {
    return courseReports.map(course => ({
      courseCode: course.courseCode,
      courseName: course.courseName,
      theoretical: course.theoreticalAttendancePercentage,
      practical: course.practicalAttendancePercentage,
    }));
  }, [courseReports]);

  // Error handling with handleApiError
  const error = queryError
    ? handleApiError(queryError, { showToast: false, defaultMessage: 'Raporlar yüklenemedi' })
    : null;

  return {
    courseReports,
    summary,
    comparisonData,
    selectedSemesterId,
    setSelectedSemesterId,
    isLoading,
    error,
    refetch: () => void refetch(),
  };
}
