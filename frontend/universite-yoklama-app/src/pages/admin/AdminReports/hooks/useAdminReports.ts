import { getNow } from '@/utils/timeUtils';
'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { reportsApi, coursesApi } from '@/services/api';
import { useSelectedSemester } from '@/hooks/useSemesters';
import type { ReportFilters, AttendanceTrendPoint } from '../types';

interface UseAdminReportsOptions {
  filters: ReportFilters;
}


function getDateRangeParams(filters: ReportFilters): { startDate?: string; endDate?: string } {
  const now = getNow();
  let startDate: string | undefined;
  let endDate: string | undefined;

  switch (filters.dateRange) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      endDate = getNow().toISOString();
      break;
    case 'month':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      endDate = getNow().toISOString();
      break;
    case 'semester':
      startDate = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000).toISOString();
      endDate = getNow().toISOString();
      break;
    case 'year':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
      endDate = getNow().toISOString();
      break;
    case 'custom':
      startDate = filters.startDate;
      endDate = filters.endDate;
      break;
  }

  return { startDate, endDate };
}


export function useAdminReports({ filters }: UseAdminReportsOptions) {
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  const dateParams = useMemo(() => getDateRangeParams(filters), [filters]);

  const reportFilter = useMemo(() => ({
    startDate: dateParams.startDate,
    endDate: dateParams.endDate,
    semesterId: selectedSemesterId ?? undefined,
  }), [dateParams, selectedSemesterId]);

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

  const {
    data: coursesOverview,
    isLoading: isCoursesLoading,
  } = useQuery({
    queryKey: ['admin-courses-overview', filters, selectedSemesterId],
    queryFn: () => reportsApi.getAdminCoursesOverview({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: studentsAtRisk,
    isLoading: isRiskLoading,
  } = useQuery({
    queryKey: ['admin-students-at-risk', filters, selectedSemesterId],
    queryFn: () => reportsApi.getStudentsAtRisk({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: riskSummary,
    isLoading: isRiskSummaryLoading,
  } = useQuery({
    queryKey: ['admin-risk-summary', selectedSemesterId],
    queryFn: () => reportsApi.getAdminRiskSummary({ semesterId: selectedSemesterId ?? undefined }),
    staleTime: 2 * 60 * 1000,
  });

  const { data: coursesPage } = useQuery({
    queryKey: ['courses-list'],
    queryFn: () => coursesApi.getAll({ pageSize: 1000 }),
    staleTime: 5 * 60 * 1000,
  });
  const courses = coursesPage?.items ?? [];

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

  const filteredCourses = useMemo(() => {
    if (!coursesOverview) return [];

    let filtered = [...coursesOverview];

    if (filters.courseId) {
      filtered = filtered.filter(c => c.courseId === filters.courseId);
    }

    if (filters.searchText) {
      const search = filters.searchText.toLowerCase();
      filtered = filtered.filter(c =>
        c.courseName.toLowerCase().includes(search) ||
        c.courseCode.toLowerCase().includes(search) ||
        c.teacherName.toLowerCase().includes(search)
      );
    }

    if (filters.courseType) {
      filtered = filtered.filter(c => c.courseType === filters.courseType);
    }

    if (filters.riskLevel) {
      filtered = filtered.filter(c => c.studentsAtRisk > 0);
    }

    return filtered;
  }, [coursesOverview, filters]);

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

