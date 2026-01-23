// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY REPORTS TYPES
// Types for faculty reports (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

// Re-export types for use by components in this feature
export type { DepartmentAttendanceSummary, FacultyCourseAttendance } from '@/types/admin.types';

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface ReportFilters {
  departmentId?: number;
  dateRange?: 'week' | 'month' | 'semester' | 'all';
  sortBy?: 'attendance' | 'students' | 'courses' | 'risk';
  sortOrder?: 'asc' | 'desc';
}

export const defaultFilters: ReportFilters = {
  departmentId: undefined,
  dateRange: 'all',
  sortBy: 'attendance',
  sortOrder: 'desc',
};

// ─────────────────────────────────────────────────────────────────────────────
// CHART DATA
// ─────────────────────────────────────────────────────────────────────────────

export interface ChartDataPoint {
  name: string;
  value: number;
  fill?: string;
}

export interface DepartmentChartData {
  name: string;
  attendanceRate: number;
  studentCount: number;
  courseCount: number;
  studentsAtRisk: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT OPTIONS
// ─────────────────────────────────────────────────────────────────────────────

export type ExportFormat = 'pdf' | 'excel' | 'csv';

export interface ExportOption {
  format: ExportFormat;
  label: string;
  icon: string;
  description: string;
}

export const EXPORT_OPTIONS: ExportOption[] = [
  {
    format: 'pdf',
    label: 'PDF',
    icon: 'FileText',
    description: 'Detaylı rapor formatı',
  },
  {
    format: 'excel',
    label: 'Excel',
    icon: 'Table',
    description: 'Tablo ve grafikler',
  },
  {
    format: 'csv',
    label: 'CSV',
    icon: 'FileSpreadsheet',
    description: 'Ham veri',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// CHART COLORS
// ─────────────────────────────────────────────────────────────────────────────

export const CHART_COLORS = {
  primary: '#12A7CD',
  secondary: '#262F59',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#6b7280',
};

export const DEPARTMENT_COLORS = [
  '#12A7CD',
  '#262F59',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

// ─────────────────────────────────────────────────────────────────────────────
// RISK LEVELS
// ─────────────────────────────────────────────────────────────────────────────

export const RISK_LEVELS = {
  low: { label: 'Düşük Risk', color: '#22c55e', threshold: 85 },
  medium: { label: 'Orta Risk', color: '#f59e0b', threshold: 70 },
  high: { label: 'Yüksek Risk', color: '#ef4444', threshold: 50 },
  critical: { label: 'Kritik Risk', color: '#dc2626', threshold: 0 },
} as const;

export function getRiskLevel(attendanceRate: number): keyof typeof RISK_LEVELS {
  if (attendanceRate >= RISK_LEVELS.low.threshold) return 'low';
  if (attendanceRate >= RISK_LEVELS.medium.threshold) return 'medium';
  if (attendanceRate >= RISK_LEVELS.high.threshold) return 'high';
  return 'critical';
}
