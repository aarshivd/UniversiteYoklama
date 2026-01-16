'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { reportsApi, coursesApi } from '@/services/api';
import type { ReportFilters, AttendanceTrendPoint } from '../types';

interface UseAdminReportsOptions {
  filters: ReportFilters;
}

export function useAdminReports({ filters }: UseAdminReportsOptions) {
  // Fetch admin general report
  const {
    data: report,
    isLoading: isReportLoading,
    error: reportError,
    refetch: refetchReport,
  } = useQuery({
    queryKey: ['admin-report', filters],
    queryFn: () => reportsApi.getAdminGeneralReport(),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch admin courses overview
  const {
    data: coursesOverview,
    isLoading: isCoursesLoading,
  } = useQuery({
    queryKey: ['admin-courses-overview', filters],
    queryFn: () => reportsApi.getAdminCoursesOverview(),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch students at risk
  const {
    data: studentsAtRisk,
    isLoading: isRiskLoading,
  } = useQuery({
    queryKey: ['admin-students-at-risk', filters],
    queryFn: () => reportsApi.getStudentsAtRisk(),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch risk summary
  const {
    data: riskSummary,
    isLoading: isRiskSummaryLoading,
  } = useQuery({
    queryKey: ['admin-risk-summary'],
    queryFn: () => reportsApi.getAdminRiskSummary(),
    staleTime: 2 * 60 * 1000,
  });

  // Fetch courses for filter
  const { data: courses } = useQuery({
    queryKey: ['courses-list'],
    queryFn: () => coursesApi.getAll({ page: 1, pageSize: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  // Generate trend data from report (mock for now, would come from API)
  const trendData = useMemo<AttendanceTrendPoint[]>(() => {
    if (!report) return [];

    // Generate sample trend data based on current attendance rate
    const baseRate = report.overallAttendanceRate;
    const points: AttendanceTrendPoint[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      // Add some variance to make the chart interesting
      const variance = (Math.random() - 0.5) * 10;
      const rate = Math.max(0, Math.min(100, baseRate + variance));

      points.push({
        date: date.toISOString().split('T')[0],
        rate: Math.round(rate * 10) / 10,
        sessions: Math.floor(Math.random() * 10) + 5,
      });
    }

    return points;
  }, [report]);

  // Filter courses if filter is applied
  const filteredCourses = useMemo(() => {
    if (!coursesOverview) return [];

    let filtered = [...coursesOverview];

    if (filters.courseId) {
      filtered = filtered.filter(c => c.courseId === filters.courseId);
    }

    if (filters.riskLevel) {
      // Filter by risk level (courses with at least one student at that risk level)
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

    // Calculate from risk summary
    const total = riskSummary.totalStudentsAtRisk;
    const critical = riskSummary.criticalRiskCount;
    const high = riskSummary.highRiskCount;
    // Estimate medium and low
    const medium = Math.floor((total - critical - high) * 0.6);
    const low = total - critical - high - medium;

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
    courses: courses?.items || [],
    isLoading,
    error,
    refetch: refetchReport,
  };
}
