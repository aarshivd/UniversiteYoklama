// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN DASHBOARD HOOK
// ═══════════════════════════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type {
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  TrendDataPoint,
} from '../types';
import type { StudentAtRiskDetail } from '@/types/report.types';
import type { Department } from '@/types/faculty.types';

const AUTO_REFRESH_INTERVAL = 60000; // 60 seconds

// Return type interface using imported types
interface UseSuperAdminDashboardReturn {
  overview: FacultyAttendanceOverview | undefined;
  departments: Department[] | undefined;
  studentsAtRisk: StudentAtRiskDetail[] | undefined;
  coursesReport: ReturnType<typeof superAdminApi.getCoursesReport> extends Promise<infer T> ? T | undefined : never;
  trendData: TrendDataPoint[];
  topDepartments: DepartmentAttendanceSummary[];
  departmentsNeedingAttention: DepartmentAttendanceSummary[];
  isLoading: boolean;
  error: string | undefined;
  refetch: () => void;
}

export function useSuperAdminDashboard(): UseSuperAdminDashboardReturn {
  // Fakülte genel özeti
  const overviewQuery = useQuery({
    queryKey: ['superadmin', 'overview'],
    queryFn: () => superAdminApi.getOverviewReport(),
    staleTime: 60000,
    refetchInterval: AUTO_REFRESH_INTERVAL,
  });

  // Bölümler
  const departmentsQuery = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 30000,
  });

  // Risk altındaki öğrenciler
  const studentsAtRiskQuery = useQuery({
    queryKey: ['superadmin', 'students-at-risk'],
    queryFn: () => superAdminApi.getStudentsAtRisk(),
    staleTime: 60000,
  });

  // Ders yoklama raporu
  const coursesReportQuery = useQuery({
    queryKey: ['superadmin', 'courses-report'],
    queryFn: () => superAdminApi.getCoursesReport(),
    staleTime: 60000,
  });

  // Generate trend data from department summaries
  const generateTrendData = (
    overview: FacultyAttendanceOverview | undefined
  ): TrendDataPoint[] => {
    if (!overview?.departmentSummaries) return [];

    // Since we don't have historical data, we'll create sample trend from departments
    const sortedDepts = [...(overview.departmentSummaries || [])].sort(
      (a, b) => b.attendanceRate - a.attendanceRate
    );

    return sortedDepts.slice(0, 7).map((dept) => ({
      date: dept.departmentName.substring(0, 3).toUpperCase(),
      value: dept.attendanceRate,
      label: dept.departmentName,
    }));
  };

  // Get top performing departments
  const getTopDepartments = (
    departments: DepartmentAttendanceSummary[] | undefined,
    count: number = 5
  ): DepartmentAttendanceSummary[] => {
    if (!departments) return [];
    return [...departments]
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .slice(0, count);
  };

  // Get departments needing attention (low attendance)
  const getDepartmentsNeedingAttention = (
    departments: DepartmentAttendanceSummary[] | undefined,
    threshold: number = 70
  ): DepartmentAttendanceSummary[] => {
    if (!departments) return [];
    return departments.filter((d) => d.attendanceRate < threshold);
  };

  return {
    // Data
    overview: overviewQuery.data,
    departments: departmentsQuery.data,
    studentsAtRisk: studentsAtRiskQuery.data,
    coursesReport: coursesReportQuery.data,

    // Computed
    trendData: generateTrendData(overviewQuery.data),
    topDepartments: getTopDepartments(overviewQuery.data?.departmentSummaries),
    departmentsNeedingAttention: getDepartmentsNeedingAttention(
      overviewQuery.data?.departmentSummaries
    ),

    // States
    isLoading:
      overviewQuery.isLoading ||
      departmentsQuery.isLoading ||
      studentsAtRiskQuery.isLoading,
    error:
      overviewQuery.error?.message ||
      departmentsQuery.error?.message ||
      studentsAtRiskQuery.error?.message,

    // Actions
    refetch: () => {
      overviewQuery.refetch();
      departmentsQuery.refetch();
      studentsAtRiskQuery.refetch();
      coursesReportQuery.refetch();
    },
  };
}
