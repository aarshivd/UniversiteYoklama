// TeacherReports Page Types
import type { TeacherCourseOverview, TeacherRiskSummary } from '@/types/report.types';

// Re-export for convenience
export type { TeacherCourseOverview, TeacherRiskSummary };

// Report summary stats
export interface ReportSummary {
  totalCourses: number;
  totalStudents: number;
  totalSessions: number;
  averageAttendanceRate: number;
  coursesAtRisk: number;
  studentsAtRisk: number;
}

// Course report data
export interface CourseReportData {
  courseId: number;
  courseCode: string;
  courseName: string;
  studentCount: number;
  totalSessions: number;
  theoreticalSessions: number;
  practicalSessions: number;
  averageAttendanceRate: number;
  theoreticalAttendanceRate: number;
  practicalAttendanceRate: number;
  studentsAtRisk: number;
  trend: 'Improving' | 'Stable' | 'Deteriorating';
}

// Chart data types
export interface CourseComparisonData {
  courseCode: string;
  courseName: string;
  theoretical: number;
  practical: number;
  average: number;
}

export interface TrendData {
  month: string;
  attendanceRate: number;
  sessions: number;
}

export interface RiskData {
  courseCode: string;
  courseName: string;
  warningCount: number;
  criticalCount: number;
  totalAtRisk: number;
}

// Trend configuration
export interface TrendConfig {
  label: string;
  color: string;
  bgColor: string;
  icon: 'up' | 'down' | 'stable';
}

export const trendConfig: Record<string, TrendConfig> = {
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
};

// Filter types
export interface ReportFilters {
  period: 'week' | 'month' | 'semester' | 'year';
  courseId: number | null;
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
];
