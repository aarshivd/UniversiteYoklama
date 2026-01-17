// ═══════════════════════════════════════════════════════════════════════════════
// USE ALFAADMIN DASHBOARD HOOK
// Data fetching and state management for AlfaAdmin dashboard
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type { RoleDistributionData, TrendDataPoint } from '../types';
import { ROLE_COLORS } from '../types';

export function useAlfaAdminDashboard() {
  // Fetch overview report
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['alfaadmin', 'overview'],
    queryFn: () => alfaAdminApi.getOverviewReport(),
    staleTime: 60000,
    refetchInterval: 60000,
  });

  // Fetch statistics
  const {
    data: statistics,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['alfaadmin', 'statistics'],
    queryFn: () => alfaAdminApi.getStatistics(),
    staleTime: 60000,
    refetchInterval: 60000,
  });

  // Fetch role distribution
  const {
    data: roleDistribution,
    isLoading: roleLoading,
    refetch: refetchRoles,
  } = useQuery({
    queryKey: ['alfaadmin', 'role-distribution'],
    queryFn: () => alfaAdminApi.getRoleDistribution(),
    staleTime: 60000,
  });

  // Fetch faculties
  const {
    data: faculties,
    isLoading: facultiesLoading,
    refetch: refetchFaculties,
  } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 60000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: riskLoading,
    refetch: refetchRisk,
  } = useQuery({
    queryKey: ['alfaadmin', 'students-at-risk'],
    queryFn: () => alfaAdminApi.getStudentsAtRisk(),
    staleTime: 60000,
  });

  // Prepare role distribution chart data
  const roleDistributionData: RoleDistributionData[] = useMemo(() => {
    if (!roleDistribution) return [];

    const total = roleDistribution.totalUsers || 1;

    return [
      {
        name: 'Öğrenci',
        value: roleDistribution.studentCount,
        color: ROLE_COLORS.student,
        percentage: (roleDistribution.studentCount / total) * 100,
      },
      {
        name: 'Öğretmen',
        value: roleDistribution.teacherCount,
        color: ROLE_COLORS.teacher,
        percentage: (roleDistribution.teacherCount / total) * 100,
      },
      {
        name: 'Danışman',
        value: roleDistribution.adminCount,
        color: ROLE_COLORS.admin,
        percentage: (roleDistribution.adminCount / total) * 100,
      },
      {
        name: 'Dekan',
        value: roleDistribution.superAdminCount,
        color: ROLE_COLORS.superAdmin,
        percentage: (roleDistribution.superAdminCount / total) * 100,
      },
      {
        name: 'Rektör',
        value: roleDistribution.alfaAdminCount,
        color: ROLE_COLORS.alfaAdmin,
        percentage: (roleDistribution.alfaAdminCount / total) * 100,
      },
    ].filter((item) => item.value > 0);
  }, [roleDistribution]);

  // Mock trend data (in real app, this would come from API)
  const trendData: TrendDataPoint[] = useMemo(() => {
    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    return days.map((day) => ({
      date: day,
      attendance: Math.floor(Math.random() * 20) + 75, // 75-95%
      sessions: Math.floor(Math.random() * 50) + 50, // 50-100 sessions
    }));
  }, []);

  // Top performing faculties
  const topFaculties = useMemo(() => {
    if (!overview?.facultySummaries) return [];

    return [...overview.facultySummaries]
      .sort((a, b) => b.attendanceRate - a.attendanceRate)
      .slice(0, 5);
  }, [overview?.facultySummaries]);

  // Faculties needing attention (low attendance)
  const facultiesNeedingAttention = useMemo(() => {
    if (!overview?.facultySummaries) return [];

    return overview.facultySummaries.filter(
      (f) => f.attendanceRate < 70 || f.studentsAtRisk > 10
    );
  }, [overview?.facultySummaries]);

  const isLoading =
    overviewLoading || statsLoading || roleLoading || facultiesLoading || riskLoading;

  const refetch = () => {
    refetchOverview();
    refetchStats();
    refetchRoles();
    refetchFaculties();
    refetchRisk();
  };

  return {
    overview,
    statistics,
    roleDistribution,
    roleDistributionData,
    faculties: faculties || [],
    studentsAtRisk: studentsAtRisk || [],
    trendData,
    topFaculties,
    facultiesNeedingAttention,
    isLoading,
    error: overviewError,
    refetch,
  };
}

export default useAlfaAdminDashboard;
