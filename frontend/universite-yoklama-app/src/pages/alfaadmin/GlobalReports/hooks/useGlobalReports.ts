// ═══════════════════════════════════════════════════════════════════════════════
// USE GLOBAL REPORTS HOOK
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type { ReportFilters } from '../types';

export function useGlobalReports({ filters }: { filters: ReportFilters }) {
  const { data: overview, isLoading: overviewLoading, refetch: refetchOverview } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'overview'],
    queryFn: () => alfaAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  const { data: facultiesReport, isLoading: facultiesLoading, refetch: refetchFaculties } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'faculties'],
    queryFn: () => alfaAdminApi.getFacultiesReport(),
    staleTime: 60000,
  });

  const { data: studentsAtRisk, isLoading: riskLoading, refetch: refetchRisk } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'students-at-risk', filters.facultyId],
    queryFn: () => alfaAdminApi.getStudentsAtRisk(filters.facultyId),
    staleTime: 60000,
  });

  const { data: courses, isLoading: coursesLoading, refetch: refetchCourses } = useQuery({
    queryKey: ['alfaadmin', 'reports', 'courses', filters.facultyId],
    queryFn: () => alfaAdminApi.getCoursesReport(filters.facultyId),
    staleTime: 60000,
  });

  const filteredFaculties = useMemo(() => {
    if (!facultiesReport) return [];
    if (!filters.facultyId) return facultiesReport;
    return facultiesReport.filter((f) => f.facultyId === filters.facultyId);
  }, [facultiesReport, filters.facultyId]);

  const summaryStats = useMemo(() => {
    if (!overview) return {
      totalFaculties: 0,
      totalDepartments: 0,
      totalStudents: 0,
      totalCourses: 0,
      overallAttendanceRate: 0,
      totalStudentsAtRisk: 0,
    };
    return {
      totalFaculties: overview.totalFaculties,
      totalDepartments: overview.totalDepartments,
      totalStudents: overview.totalStudents,
      totalCourses: overview.totalCourses,
      overallAttendanceRate: overview.overallAttendanceRate,
      totalStudentsAtRisk: studentsAtRisk?.length || 0,
    };
  }, [overview, studentsAtRisk]);

  const isLoading = overviewLoading || facultiesLoading || riskLoading || coursesLoading;

  const refetch = () => {
    refetchOverview();
    refetchFaculties();
    refetchRisk();
    refetchCourses();
  };

  return {
    overview,
    faculties: filteredFaculties,
    studentsAtRisk: studentsAtRisk || [],
    courses: courses || [],
    summaryStats,
    isLoading,
    refetch,
  };
}

export default useGlobalReports;
