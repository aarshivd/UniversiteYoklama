'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { reportsApi, coursesApi } from '@/services/api';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { ReportFilters, AttendanceTrendPoint } from '../types';

interface UseAdminReportsOptions {
  filters: ReportFilters;
}

/**
 * Helper function to calculate date range parameters from filters
 */
function getDateRangeParams(filters: ReportFilters): { startDate?: string; endDate?: string } {
  const now = new Date();
  let startDate: string | undefined;
  let endDate: string | undefined;

  switch (filters.dateRange) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      endDate = new Date().toISOString();
      break;
    case 'month':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      endDate = new Date().toISOString();
      break;
    case 'semester':
      startDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000).toISOString();
      endDate = new Date().toISOString();
      break;
    case 'year':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
      endDate = new Date().toISOString();
      break;
    case 'custom':
      startDate = filters.startDate;
      endDate = filters.endDate;
      break;
  }

  return { startDate, endDate };
}


export function useAdminReports({ filters }: UseAdminReportsOptions) {
  // Dönem seçimi
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  // Calculate date range params based on filters
  const dateParams = useMemo(() => getDateRangeParams(filters), [filters]);

  // Build filter with semester
  const reportFilter = useMemo(() => ({
    startDate: dateParams.startDate,
    endDate: dateParams.endDate,
    semesterId: selectedSemesterId ?? undefined,
  }), [dateParams, selectedSemesterId]);

  // Fetch admin general report with filter params
  const {
    data: report,
    isLoading: isReportLoading,
    error: reportError,
    refetch: refetchReport,
  } = useQuery({
    queryKey: ['admin-report', filters, selectedSemesterId],
    queryFn: () => reportsApi.getAdminGeneralReport(reportFilter),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch admin courses overview
  const {
    data: coursesOverview,
    isLoading: isCoursesLoading,
  } = useQuery({
    queryKey: ['admin-courses-overview', filters, selectedSemesterId],
    queryFn: () => reportsApi.getAdminCoursesOverview({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: isRiskLoading,
  } = useQuery({
    queryKey: ['admin-students-at-risk', filters, selectedSemesterId],
    queryFn: () => reportsApi.getStudentsAtRisk({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch risk summary
  const {
    data: riskSummary,
    isLoading: isRiskSummaryLoading,
  } = useQuery({
    queryKey: ['admin-risk-summary', selectedSemesterId],
    queryFn: () => reportsApi.getAdminRiskSummary({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch courses for filter (paginated — tum dersleri al)
  const { data: coursesPage } = useQuery({
    queryKey: ['courses-list'],
    queryFn: () => coursesApi.getAll({ pageSize: 1000 }),
    staleTime: 5 * 60 * 1000,
  });
  const courses = coursesPage?.items ?? [];

  // Use real daily attendance data from backend
  const trendData = useMemo<AttendanceTrendPoint[]>(() => {
    if (!report?.dailyAttendance?.length) return [];

    return report.dailyAttendance
      .map(d => ({
        date: d.date,
        rate: Math.round(d.attendanceRate * 10) / 10,
        sessions: d.totalSessions,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [report]);

  // Filter courses by all active filters
  const filteredCourses = useMemo(() => {
    if (!coursesOverview) return [];

    let filtered = [...coursesOverview];

    // Course ID filter
    if (filters.courseId) {
      filtered = filtered.filter(c => c.courseId === filters.courseId);
    }

    // Text search filter
    if (filters.searchText) {
      const search = filters.searchText.toLowerCase();
      filtered = filtered.filter(c =>
        c.courseName.toLowerCase().includes(search) ||
        c.courseCode.toLowerCase().includes(search) ||
        c.teacherName.toLowerCase().includes(search)
      );
    }

    // Course type filter
    if (filters.courseType) {
      filtered = filtered.filter(c => c.courseType === filters.courseType);
    }

    // Risk level filter
    if (filters.riskLevel) {
      filtered = filtered.filter(c => c.studentsAtRisk > 0);
    }

    return filtered;
  }, [coursesOverview, filters]);

  // Summary stats
  const summary = useMemo(() => {
    if (!report) {
      return {
        totalCourses: 0,
        totalStudents: 0,
        totalTeachers: 0,
        totalSessions: 0,
        attendanceRate: 0,
        studentsAtRisk: 0,
        pendingExcuses: 0,
        departmentName: '',
        facultyName: '',
      };
    }

    return {
      totalCourses: report.totalCourses,
      totalStudents: report.totalStudents,
      totalTeachers: report.totalTeachers,
      totalSessions: report.totalSessions,
      attendanceRate: report.overallAttendanceRate,
      studentsAtRisk: report.studentsAtRisk,
      pendingExcuses: report.pendingExcuses,
      departmentName: report.departmentName,
      facultyName: report.facultyName,
    };
  }, [report]);

  // Risk breakdown
  const riskBreakdown = useMemo(() => {
    if (!riskSummary) {
      return {
        total: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      };
    }

    const total = riskSummary.totalRiskStudents ?? riskSummary.totalStudentsAtRisk ?? 0;
    const critical = riskSummary.criticalRiskCount || 0;
    const high = riskSummary.highRiskCount || 0;
    const medium = Math.max(0, total - critical - high);
    const low = 0;

    return { total, critical, high, medium, low };
  }, [riskSummary]);

  const isLoading = isReportLoading || isCoursesLoading || isRiskLoading || isRiskSummaryLoading;
  const error = reportError;

  return {
    report,
    coursesOverview: filteredCourses,
    studentsAtRisk: studentsAtRisk || [],
    riskSummary,
    riskBreakdown,
    trendData,
    summary,
    courses: courses ?? [],
    isLoading,
    error,
    refetch: refetchReport,
    selectedSemesterId,
    setSelectedSemesterId,
  };
}
