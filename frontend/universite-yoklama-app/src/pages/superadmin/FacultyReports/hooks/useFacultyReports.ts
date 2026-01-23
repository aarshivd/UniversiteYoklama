// ═══════════════════════════════════════════════════════════════════════════════
// USE FACULTY REPORTS HOOK
// Data fetching and state management for faculty reports
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type { ReportFilters, DepartmentChartData } from '../types';
import { DEPARTMENT_COLORS } from '../types';
import type { DepartmentAttendanceSummary, FacultyCourseAttendance } from '@/types/admin.types';

interface UseFacultyReportsOptions {
  filters: ReportFilters;
}

// Return type interface for useFacultyReports hook
interface UseFacultyReportsReturn {
  overview: ReturnType<typeof superAdminApi.getOverviewReport> extends Promise<infer T> ? T | undefined : never;
  departments: DepartmentAttendanceSummary[];
  courses: FacultyCourseAttendance[];
  studentsAtRisk: ReturnType<typeof superAdminApi.getStudentsAtRisk> extends Promise<infer T> ? T : never;
  departmentChartData: DepartmentChartData[];
  summaryStats: {
    totalDepartments: number;
    totalCourses: number;
    totalStudents: number;
    totalTeachers: number;
    overallAttendanceRate: number;
    totalStudentsAtRisk: number;
  };
  topPerformers: DepartmentAttendanceSummary[];
  bottomPerformers: DepartmentAttendanceSummary[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useFacultyReports({ filters }: UseFacultyReportsOptions): UseFacultyReportsReturn {
  // Fetch overview report
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['superadmin', 'reports', 'overview'],
    queryFn: () => superAdminApi.getOverviewReport(),
    staleTime: 60000,
  });

  // Fetch courses report
  const {
    data: coursesData,
    isLoading: coursesLoading,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['superadmin', 'reports', 'courses'],
    queryFn: () => superAdminApi.getCoursesReport(),
    staleTime: 60000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: riskLoading,
    refetch: refetchRisk,
  } = useQuery({
    queryKey: ['superadmin', 'reports', 'students-at-risk', filters.departmentId],
    queryFn: () => superAdminApi.getStudentsAtRisk(),
    staleTime: 60000,
  });

  // Filter students at risk by department (client-side)
  const filteredStudentsAtRisk = useMemo(() => {
    if (!studentsAtRisk) return [];
    if (!filters.departmentId || !overview?.departmentSummaries) return studentsAtRisk;

    // Find department name from departmentId
    const selectedDepartment = overview.departmentSummaries.find(
      (d) => d.departmentId === filters.departmentId
    );
    if (!selectedDepartment) return studentsAtRisk;

    // Filter by department name (StudentAtRiskDetail uses departmentName, not departmentId)
    return studentsAtRisk.filter((s) => s.departmentName === selectedDepartment.departmentName);
  }, [studentsAtRisk, filters.departmentId, overview?.departmentSummaries]);

  // Filter and sort departments
  const departments = useMemo(() => {
    if (!overview?.departmentSummaries) return [];

    let filtered = [...overview.departmentSummaries];

    // Filter by department
    if (filters.departmentId) {
      filtered = filtered.filter((d) => d.departmentId === filters.departmentId);
    }

    // Sort
    const sortKey = filters.sortBy || 'attendance';
    const sortOrder = filters.sortOrder || 'desc';

    filtered.sort((a, b) => {
      let valueA: number, valueB: number;

      switch (sortKey) {
        case 'attendance':
          valueA = a.attendanceRate;
          valueB = b.attendanceRate;
          break;
        case 'students':
          valueA = a.studentCount;
          valueB = b.studentCount;
          break;
        case 'courses':
          valueA = a.courseCount;
          valueB = b.courseCount;
          break;
        case 'risk':
          valueA = a.studentsAtRisk;
          valueB = b.studentsAtRisk;
          break;
        default:
          valueA = a.attendanceRate;
          valueB = b.attendanceRate;
      }

      return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
    });

    return filtered;
  }, [overview?.departmentSummaries, filters]);

  // Filter courses
  const courses = useMemo(() => {
    if (!coursesData) return [];

    let filtered = [...coursesData];

    // Filter by department
    if (filters.departmentId) {
      filtered = filtered.filter((c) => c.departmentId === filters.departmentId);
    }

    // Sort by attendance rate descending
    filtered.sort((a, b) => b.attendanceRate - a.attendanceRate);

    return filtered;
  }, [coursesData, filters]);

  // Prepare chart data
  const departmentChartData: DepartmentChartData[] = useMemo(() => {
    return departments.map((d, index) => ({
      name: d.departmentName.length > 15
        ? d.departmentName.substring(0, 15) + '...'
        : d.departmentName,
      attendanceRate: d.attendanceRate,
      studentCount: d.studentCount,
      courseCount: d.courseCount,
      studentsAtRisk: d.studentsAtRisk,
      fill: DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length],
    }));
  }, [departments]);

  // Summary stats
  const summaryStats = useMemo(() => {
    if (!overview) {
      return {
        totalDepartments: 0,
        totalCourses: 0,
        totalStudents: 0,
        totalTeachers: 0,
        overallAttendanceRate: 0,
        totalStudentsAtRisk: filteredStudentsAtRisk.length,
      };
    }

    return {
      totalDepartments: overview.totalDepartments,
      totalCourses: overview.totalCourses,
      totalStudents: overview.totalStudents,
      totalTeachers: overview.totalTeachers,
      overallAttendanceRate: overview.overallAttendanceRate,
      totalStudentsAtRisk: filteredStudentsAtRisk.length,
    };
  }, [overview, filteredStudentsAtRisk]);

  // Top and bottom performers
  const topPerformers = useMemo(() => {
    return [...departments].sort((a, b) => b.attendanceRate - a.attendanceRate).slice(0, 3);
  }, [departments]);

  const bottomPerformers = useMemo(() => {
    return [...departments].sort((a, b) => a.attendanceRate - b.attendanceRate).slice(0, 3);
  }, [departments]);

  const isLoading = overviewLoading || coursesLoading || riskLoading;

  const refetch = () => {
    refetchOverview();
    refetchCourses();
    refetchRisk();
  };

  return {
    overview,
    departments,
    courses,
    studentsAtRisk: filteredStudentsAtRisk,
    departmentChartData,
    summaryStats,
    topPerformers,
    bottomPerformers,
    isLoading,
    error: overviewError,
    refetch,
  };
}

export default useFacultyReports;
