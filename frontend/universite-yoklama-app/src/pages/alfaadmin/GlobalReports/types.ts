// ═══════════════════════════════════════════════════════════════════════════════
// GLOBAL REPORTS TYPES
// Types for university-wide reports (AlfaAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

export interface ReportFilters {
  facultyId?: number;
  dateRange?: 'week' | 'month' | 'semester' | 'all';
}

export const defaultFilters: ReportFilters = {
  facultyId: undefined,
  dateRange: 'all',
};

export type ExportFormat = 'pdf' | 'excel' | 'csv';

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
