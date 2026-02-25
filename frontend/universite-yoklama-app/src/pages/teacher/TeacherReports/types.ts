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
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/20',
    icon: 'up',
  },
  Stable: {
    label: 'Sabit',
    color: 'text-mtu-gray-500 dark:text-mtu-gray-400',
    bgColor: 'bg-mtu-navy-50/40 dark:bg-white/10',
    icon: 'stable',
  },
  Deteriorating: {
    label: 'Düşüyor',
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-50/60 dark:bg-mtu-orange-500/20',
    icon: 'down',
  },
} as const;

// Chart renkleri (Recharts hex değerleri)
export const CHART_COLORS = {
  theoretical: '#12A7CD',  // mtu-turquoise
  practical: '#EF7F1A',    // mtu-orange
  trend: '#12A7CD',
  success: '#12A7CD',
  warning: '#B99C71',      // mtu-gold
  danger: '#EF7F1A',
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
