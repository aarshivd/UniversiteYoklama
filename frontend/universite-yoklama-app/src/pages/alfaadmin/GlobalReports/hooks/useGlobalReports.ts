
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type {
  ReportFilters,
  AttendanceSummaryStats,
  FacultyChartData,
  SessionDistributionData,
  FacultyRiskData,
} from '../types';
import { CHART_COLORS } from '../types';
import type { FacultyCourseAttendance } from '@/types/admin.types';
import { ATTENDANCE_THRESHOLDS } from '@/utils/chartHelpers';

export function useGlobalReports({ filters }: { filters: ReportFilters }) {
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'overview'],
    queryFn: () => alfaAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  const {
    data: facultiesReport,
    isLoading: facultiesLoading,
    error: facultiesError,
    refetch: refetchFaculties,
  } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'faculties'],
    queryFn: () => alfaAdminApi.getFacultiesReport(),
    staleTime: 60000,
  });

  const singleFacultyId = filters.facultyIds.length === 1 ? filters.facultyIds[0] : undefined;
  const {
    data: coursesReport,
    isLoading: coursesLoading,
    error: coursesError,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'courses', singleFacultyId],
    queryFn: () => alfaAdminApi.getCoursesReport(singleFacultyId),
    staleTime: 60000,
  });

  const {
    data: studentsAtRisk,
    isLoading: riskLoading,
    error: riskError,
    refetch: refetchRisk,
  } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'students-at-risk', singleFacultyId],
    queryFn: () => alfaAdminApi.getStudentsAtRisk(singleFacultyId),
    staleTime: 60000,
  });

  const {
    data: statistics,
    isLoading: statsLoading,
    error: statsError,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['alfaadmin', 'statistics'],
    queryFn: () => alfaAdminApi.getStatistics(),
    staleTime: 60000,
  });

  const { data: faculties } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 60000,
  });

  const filteredFaculties = useMemo(() => {
    if (!facultiesReport) return [];
    if (!filters.facultyIds.length) return facultiesReport;
    return facultiesReport.filter((f) => filters.facultyIds.includes(f.facultyId));
  }, [facultiesReport, filters.facultyIds]);

  const summaryStats = useMemo<AttendanceSummaryStats>(() => ({
    totalSessions: overview?.totalSessions ?? 0,
    totalAttendanceRecords: statistics?.totalAttendanceRecords ?? 0,
    overallAttendanceRate: overview?.overallAttendanceRate ?? 0,
    totalStudentsAtRisk: overview?.totalStudentsAtRisk ?? studentsAtRisk?.length ?? 0,
    totalCourses: overview?.totalCourses ?? 0,
    totalFaculties: overview?.totalFaculties ?? filteredFaculties.length ?? 0,
  }), [overview, statistics, studentsAtRisk, filteredFaculties]);

  const facultyChartData = useMemo<FacultyChartData[]>(() => {
    if (!filteredFaculties.length) return [];
    return filteredFaculties.map((f) => ({
      name: f.facultyName,
      attendanceRate: f.attendanceRate,
      studentCount: f.studentCount,
      departmentCount: f.departmentCount,
      courseCount: f.courseCount,
      studentsAtRisk: f.studentsAtRisk,
    }));
  }, [filteredFaculties]);

  const sessionDistributionData = useMemo<SessionDistributionData[]>(() => {
    if (!filteredFaculties.length) return [];
    return filteredFaculties
      .filter((f) => f.totalSessions > 0)
      .map((f, i) => ({
        name: f.facultyName,
        value: f.totalSessions,
        color: CHART_COLORS[i % CHART_COLORS.length] ?? '#12A7CD',
      }));
  }, [filteredFaculties]);

  const activeCourses = useMemo(() => {
    if (!coursesReport?.length) return [];
    return [...coursesReport].filter((c) => c.totalSessions > 0);
  }, [coursesReport]);

  const topCourses = useMemo<FacultyCourseAttendance[]>(() => {
    return activeCourses
      .filter((c) => c.attendanceRate >= ATTENDANCE_THRESHOLDS.WARNING)
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .slice(0, 5);
  }, [activeCourses]);

  const bottomCourses = useMemo<FacultyCourseAttendance[]>(() => {
    return activeCourses
      .filter((c) => c.attendanceRate < ATTENDANCE_THRESHOLDS.WARNING)
      .sort((a, b) => a.attendanceRate - b.attendanceRate)
      .slice(0, 5);
  }, [activeCourses]);

  const riskByFaculty = useMemo<FacultyRiskData[]>(() => {
    if (!filteredFaculties.length) return [];
    return filteredFaculties
      .map((f) => ({
        facultyName: f.facultyName,
        riskCount: f.studentsAtRisk,
        totalStudents: f.studentCount,
      }))
      .sort((a, b) => b.riskCount - a.riskCount);
  }, [filteredFaculties]);

  const isLoading = overviewLoading || facultiesLoading || riskLoading || coursesLoading || statsLoading;
  const error = overviewError || facultiesError || riskError || coursesError || statsError;
  const hasError = !!error;

  const refetch = () => {
    refetchOverview();
    refetchFaculties();
    refetchCourses();
    refetchRisk();
    refetchStats();
  };

  return {
    overview,
    faculties: filteredFaculties,
    allFaculties: facultiesReport || [],
    coursesReport: coursesReport || [],
    studentsAtRisk: studentsAtRisk || [],
    statistics,
    facultyOptions: faculties || [],

    summaryStats,
    facultyChartData,
    sessionDistributionData,
    topCourses,
    bottomCourses,
    riskByFaculty,

    isLoading,
    error,
    hasError,
    refetch,
  };
}

export default useGlobalReports;

