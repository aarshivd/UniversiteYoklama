// TeacherReports Page Types
import type { TeacherCourseOverview, TeacherRiskSummary } from '@/types/report.types';

// Re-export for convenience
export type { TeacherCourseOverview, TeacherRiskSummary };

// Report summary stats
export interface ReportSummary {
  readonly totalCourses: number;
  readonly totalStudents: number;
  readonly totalSessions: number;
  readonly averageAttendanceRate: number;
  readonly coursesAtRisk: number;
  readonly studentsAtRisk: number;
}

// Course report data
export interface CourseReportData {
  readonly courseId: number;
  readonly courseCode: string;
  readonly courseName: string;
  readonly studentCount: number;
  readonly totalSessions: number;
  readonly theoreticalSessions: number;
  readonly practicalSessions: number;
  readonly averageAttendanceRate: number;
  readonly theoreticalAttendanceRate: number;
  readonly practicalAttendanceRate: number;
  readonly studentsAtRisk: number;
  readonly trend: TrendType;
}

// Chart data types
export interface CourseComparisonData {
  readonly courseCode: string;
  readonly courseName: string;
  readonly theoretical: number;
  readonly practical: number;
  readonly average: number;
}

export interface TrendData {
  readonly month: string;
  readonly attendanceRate: number;
  readonly sessions: number;
}

export interface RiskData {
  readonly courseCode: string;
  readonly courseName: string;
  readonly warningCount: number;
  readonly criticalCount: number;
  readonly totalAtRisk: number;
}

// Trend type
export type TrendType = 'Improving' | 'Stable' | 'Deteriorating';

// Trend configuration
export interface TrendConfig {
  readonly label: string;
  readonly color: string;
  readonly bgColor: string;
  readonly icon: 'up' | 'down' | 'stable';
}

export const trendConfig: Readonly<Record<TrendType, TrendConfig>> = {
  Improving: {
    label: 'Yükseliyor',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    icon: 'up',
  },
  Stable: {
    label: 'Sabit',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-white/10',
    icon: 'stable',
  },
  Deteriorating: {
    label: 'Düşüyor',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    icon: 'down',
  },
} as const;

// Filter types
export interface ReportFilters {
  readonly period: 'week' | 'month' | 'semester' | 'year';
  readonly courseId: number | null;
}

export const defaultFilters: ReportFilters = {
  period: 'semester',
  courseId: null,
};

export const periodOptions = [
  { value: 'week', label: 'Bu Hafta' },
  { value: 'month', label: 'Bu Ay' },
  { value: 'semester', label: 'Bu Dönem' },
  { value: 'year', label: 'Bu Yıl' },
] as const;
