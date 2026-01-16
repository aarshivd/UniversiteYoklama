// MyReports Page Types

import type {
  StudentAttendanceReport,
  StudentCourseReport,
  RiskLevel,
  Trend,
} from '@/types/report.types';

// Re-export for convenience
export type { StudentAttendanceReport, StudentCourseReport, RiskLevel, Trend };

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

// Risk level configuration
export interface RiskConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const riskLevelConfig: Record<RiskLevel, RiskConfig> = {
  Low: {
    label: 'Düşük Risk',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
  },
  Medium: {
    label: 'Orta Risk',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/30',
  },
  High: {
    label: 'Yüksek Risk',
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/20',
    borderColor: 'border-orange-500/30',
  },
  Critical: {
    label: 'Kritik Risk',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
  },
};

// Trend configuration
export interface TrendConfig {
  label: string;
  color: string;
  icon: 'up' | 'down' | 'stable';
}

export const trendConfig: Record<Trend, TrendConfig> = {
  Improving: {
    label: 'Yükseliyor',
    color: 'text-emerald-400',
    icon: 'up',
  },
  Stable: {
    label: 'Sabit',
    color: 'text-mtu-gray-400',
    icon: 'stable',
  },
  Deteriorating: {
    label: 'Düşüyor',
    color: 'text-red-400',
    icon: 'down',
  },
};
