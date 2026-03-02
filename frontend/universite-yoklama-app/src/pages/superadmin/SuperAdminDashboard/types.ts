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
  variant: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange' | 'success' | 'danger' | 'gradient';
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

// Activity type colors (dual-theme)
export const activityTypeColors: Record<string, string> = {
  Create: 'text-emerald-600 dark:text-emerald-400',
  Update: 'text-blue-600 dark:text-blue-400',
  Delete: 'text-red-600 dark:text-red-400',
  Login: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  Logout: 'text-mtu-gray-600 dark:text-mtu-gray-400',
  Approve: 'text-emerald-600 dark:text-emerald-400',
  Reject: 'text-amber-600 dark:text-amber-400',
  Promote: 'text-purple-600 dark:text-purple-400',
  Demote: 'text-orange-600 dark:text-orange-400',
};

// Activity type background colors for icon containers (dual-theme)
export const activityTypeBgColors: Record<string, string> = {
  Create: 'bg-emerald-100/60 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20',
  Update: 'bg-blue-100/60 dark:bg-blue-500/10 border border-blue-200/50 dark:border-blue-500/20',
  Delete: 'bg-red-100/60 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20',
  Login: 'bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20',
  Logout: 'bg-mtu-gray-100/60 dark:bg-mtu-gray-500/10 border border-mtu-gray-200/50 dark:border-mtu-gray-500/20',
  Approve: 'bg-emerald-100/60 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-emerald-500/20',
  Reject: 'bg-amber-100/60 dark:bg-amber-500/10 border border-amber-200/50 dark:border-amber-500/20',
  Promote: 'bg-purple-100/60 dark:bg-purple-500/10 border border-purple-200/50 dark:border-purple-500/20',
  Demote: 'bg-orange-100/60 dark:bg-orange-500/10 border border-orange-200/50 dark:border-orange-500/20',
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
// UNIFIED STAT ITEM (for embedded gradient stats)
// ─────────────────────────────────────────────────────────────────────────────

export interface UnifiedStatItem {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  cardBg?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// COURSE TYPE COLORS
// ─────────────────────────────────────────────────────────────────────────────

export const COURSE_TYPE_COLORS = {
  Theoretical: {
    badge: 'secondary' as const,
    label: 'Teorik',
    shortLabel: 'T',
    iconBg: 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20',
    iconColor: 'text-mtu-navy-600 dark:text-mtu-navy-400',
  },
  Practical: {
    badge: 'primary' as const,
    label: 'Uygulamalı',
    shortLabel: 'U',
    iconBg: 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20',
    iconColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
  },
} as const;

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
