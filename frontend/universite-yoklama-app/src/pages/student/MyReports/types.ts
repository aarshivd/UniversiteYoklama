// MyReports Page Types

import type { StudentCourseReport } from '@/types/report.types';

// Re-export for convenience
export type { StudentCourseReport };

// Summary statistics for display
export interface ReportSummary {
  totalCourses: number;
  overallAttendanceRate: number;
  riskCourses: number;
  healthyCourses: number;
}

// Chart data types
export interface AttendanceChartData {
  name: string;
  value: number;
  color: string;
}

export interface CourseComparisonData {
  courseCode: string;
  courseName: string;
  theoretical: number;
  practical: number;
}

export interface MonthlyTrendData {
  month: string;
  attendanceRate: number;
  present: number;
  absent: number;
}

// Status configuration for course report cards
export interface StatusConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export function getStatusConfig(status: string): StatusConfig {
  switch (status) {
    case 'Güvenli':
      return {
        label: 'Güvenli',
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/20',
        borderColor: 'border-emerald-500/30',
      };
    case 'Risk':
      return {
        label: 'Riskli',
        color: 'text-amber-400',
        bgColor: 'bg-amber-500/20',
        borderColor: 'border-amber-500/30',
      };
    case 'Devamsız':
      return {
        label: 'Devamsız',
        color: 'text-red-400',
        bgColor: 'bg-red-500/20',
        borderColor: 'border-red-500/30',
      };
    default:
      return {
        label: status || 'Bilinmiyor',
        color: 'text-mtu-gray-400',
        bgColor: 'bg-mtu-gray-500/20',
        borderColor: 'border-mtu-gray-500/30',
      };
  }
}
