// ═══════════════════════════════════════════════════════════════════════════════
// SUPERADMIN DASHBOARD TYPES
// ═══════════════════════════════════════════════════════════════════════════════

import type {
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  FacultyCourseAttendance,
} from '@/types/admin.types';
import type { StudentAtRiskDetail } from '@/types/report.types';
import type { Department } from '@/types/faculty.types';

// Re-export base types for convenience
export type {
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  FacultyCourseAttendance,
  StudentAtRiskDetail,
  Department,
};

// ─────────────────────────────────────────────────────────────────────────────
// STATS GRID
// ─────────────────────────────────────────────────────────────────────────────

export interface StatCardConfig {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange';
  trend?: {
    value: number;
    label: string;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// TREND DATA
// ─────────────────────────────────────────────────────────────────────────────

export interface TrendDataPoint {
  date: string;
  value: number;
  label?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVITY
// ─────────────────────────────────────────────────────────────────────────────

export interface RecentActivity {
  id: number;
  type: string;
  description: string;
  entityName: string;
  userName?: string;
  timestamp: string;
}

// Activity type colors
export const activityTypeColors: Record<string, string> = {
  Create: 'text-emerald-400',
  Update: 'text-blue-400',
  Delete: 'text-red-400',
  Login: 'text-mtu-turquoise-400',
  Logout: 'text-mtu-gray-400',
  Approve: 'text-emerald-400',
  Reject: 'text-amber-400',
  Promote: 'text-purple-400',
  Demote: 'text-orange-400',
};

// Activity type icons
export const activityTypeIcons: Record<string, string> = {
  Create: 'Plus',
  Update: 'Edit',
  Delete: 'Trash2',
  Login: 'LogIn',
  Logout: 'LogOut',
  Approve: 'CheckCircle',
  Reject: 'XCircle',
  Promote: 'ArrowUp',
  Demote: 'ArrowDown',
};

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
