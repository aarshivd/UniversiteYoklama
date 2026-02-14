// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN REPORTS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

import type { RiskLevel } from '@/types/report.types';

// ─────────────────────────────────────────────────────────────────────────────
// LOCAL TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ReportFilters {
  dateRange: 'week' | 'month' | 'semester' | 'year' | 'custom';
  startDate?: string;
  endDate?: string;
  courseId?: number;
  riskLevel?: RiskLevel;
  searchText?: string;
  courseType?: string;
}

export interface AttendanceTrendPoint {
  date: string;
  rate: number;
  sessions: number;
}

export interface DepartmentComparisonData {
  departmentId: number;
  departmentName: string;
  attendanceRate: number;
  studentCount: number;
  courseCount: number;
  studentsAtRisk: number;
}

export interface ExportConfig {
  format: 'excel' | 'pdf' | 'csv';
  reportType: 'general' | 'courses' | 'students' | 'risk' | 'sessions';
  dateRange: {
    startDate?: string;
    endDate?: string;
  };
  includeCharts: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

export const DATE_RANGE_OPTIONS = [
  { value: 'week', label: 'Bu Hafta' },
  { value: 'month', label: 'Bu Ay' },
  { value: 'semester', label: 'Bu Dönem' },
  { value: 'year', label: 'Bu Yıl' },
  { value: 'custom', label: 'Özel Tarih' },
] as const;

export const EXPORT_FORMATS = [
  { value: 'excel', label: 'Excel (.xlsx)', icon: 'FileSpreadsheet' },
  { value: 'pdf', label: 'PDF (.pdf)', icon: 'FileText' },
  { value: 'csv', label: 'CSV (.csv)', icon: 'FileCode' },
] as const;

export const REPORT_TYPES = [
  { value: 'general', label: 'Genel Rapor', description: 'Tüm istatistikler' },
  { value: 'courses', label: 'Ders Raporu', description: 'Ders bazlı detaylar' },
  { value: 'students', label: 'Öğrenci Raporu', description: 'Öğrenci listesi' },
  { value: 'risk', label: 'Risk Raporu', description: 'Riskli öğrenciler' },
  { value: 'sessions', label: 'Oturum Raporu', description: 'Oturum detayları' },
] as const;

export const RISK_COLORS: Record<RiskLevel, string> = {
  Low: '#22c55e',
  Medium: '#f59e0b',
  High: '#f97316',
  Critical: '#ef4444',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  Low: 'Düşük',
  Medium: 'Orta',
  High: 'Yüksek',
  Critical: 'Kritik',
};

export const CHART_COLORS = {
  primary: '#12A7CD',
  secondary: '#262F59',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#6b7280',
};
