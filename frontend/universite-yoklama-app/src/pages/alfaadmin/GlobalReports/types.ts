// ═══════════════════════════════════════════════════════════════════════════════
// GLOBAL REPORTS TYPES
// Types for university-wide attendance reports (AlfaAdmin / Rektör)
// Only attendance (yoklama) related data — no user counts
// ═══════════════════════════════════════════════════════════════════════════════

// Re-export backend types for component use
export type {
  UniversityAttendanceOverview,
  FacultyAttendanceSummary,
  FacultyCourseAttendance,
} from '@/types/admin.types';
export type { StudentAtRiskDetail } from '@/types/report.types';
export type { SystemStatistics } from '@/types/dashboard.types';

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface ReportFilters {
  facultyIds: number[];
  dateRange?: 'week' | 'month' | 'semester' | 'all';
}

export const defaultFilters: ReportFilters = {
  facultyIds: [],
  dateRange: 'all',
};

export type ExportFormat = 'pdf' | 'excel';

// ─────────────────────────────────────────────────────────────────────────────
// ATTENDANCE SUMMARY STATS (6 KPI — yoklama odaklı)
// ─────────────────────────────────────────────────────────────────────────────

export interface AttendanceSummaryStats {
  totalSessions: number;
  totalAttendanceRecords: number;
  overallAttendanceRate: number;
  totalStudentsAtRisk: number;
  totalCourses: number;
  totalFaculties: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART DATA SHAPES
// ─────────────────────────────────────────────────────────────────────────────

export interface FacultyChartData {
  name: string;
  attendanceRate: number;
  studentCount: number;
  departmentCount: number;
  courseCount: number;
  studentsAtRisk: number;
}

export interface SessionDistributionData {
  name: string;
  value: number;
  color: string;
}

export interface FacultyRiskData {
  facultyName: string;
  riskCount: number;
  totalStudents: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export interface GlobalExportConfig {
  format: 'pdf' | 'excel';
  reportType: 'general' | 'faculties' | 'courses' | 'risk' | 'complete';
  includeCharts: boolean;
}

export const GLOBAL_EXPORT_FORMATS = [
  { value: 'pdf', label: 'PDF Rapor', icon: 'FileText' },
  { value: 'excel', label: 'Excel Tablosu', icon: 'FileSpreadsheet' },
] as const;

export const GLOBAL_REPORT_TYPES = [
  { value: 'complete', label: 'Tam Rapor', description: 'Tüm raporları içeren kapsamlı döküman' },
  { value: 'general', label: 'Genel Özet', description: 'Üniversite geneli yoklama özeti' },
  { value: 'faculties', label: 'Fakülte Raporu', description: 'Fakülte bazlı katılım detayları' },
  { value: 'courses', label: 'Ders Raporu', description: 'Tüm derslerin katılım verileri' },
  { value: 'risk', label: 'Fakülte Devamsızlık Özeti', description: 'Fakülte bazlı devamsızlık dağılımı' },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

export const CHART_COLORS = [
  '#12A7CD',
  '#262F59',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

export const getAttendanceColor = (rate: number): string => {
  if (rate >= 80) return '#22c55e';
  if (rate >= 60) return '#12A7CD';
  if (rate >= 40) return '#f59e0b';
  return '#ef4444';
};

export const getAttendanceVariant = (rate: number): 'success' | 'warning' | 'danger' => {
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'warning';
  return 'danger';
};
