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
  format: 'excel' | 'pdf';
  reportType: 'general' | 'courses' | 'students' | 'risk' | 'sessions' | 'exams';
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
  { value: 'pdf', label: 'PDF (.pdf)', icon: 'FileText' },
  { value: 'excel', label: 'Excel (.xlsx)', icon: 'FileSpreadsheet' },
] as const;

export const REPORT_TYPES = [
  { value: 'general', label: 'Genel Rapor', description: 'Tüm istatistikler, dersler ve risk özeti' },
  { value: 'courses', label: 'Ders Raporu', description: 'Her ders detaylı tablo (tip, katılım, risk)' },
  { value: 'students', label: 'Öğrenci Raporu', description: 'Tüm öğrencilerin ders bazlı katılım durumu' },
  { value: 'risk', label: 'Risk Raporu', description: 'Risk analizi ve devamsız öğrenci detayları' },
  { value: 'sessions', label: 'Oturum Raporu', description: 'Her dersin tüm oturum detayları' },
  { value: 'exams', label: 'Sınav Raporu', description: 'Sınav yoklama detayları (Vize/Final/Bütünleme)' },
] as const;

export const RISK_COLORS: Record<RiskLevel, string> = {
  Low: '#16a34a',
  Medium: '#B99C71',
  High: '#EF7F1A',
  Critical: '#DC2626',
  Warning: '#EF7F1A',
  Exceeded: '#DC2626',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  Low: 'Düşük',
  Medium: 'Orta',
  High: 'Yüksek',
  Critical: 'Kritik',
  Warning: 'Uyarı',
  Exceeded: 'Aşıldı',
};

export const CHART_COLORS = {
  primary: '#12A7CD',
  secondary: '#262F59',
  success: '#16a34a',
  warning: '#B99C71',
  danger: '#DC2626',
  muted: '#727271',
};
