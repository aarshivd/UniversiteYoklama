// ═══════════════════════════════════════════════════════════════════════════════
// ALFAADMIN DASHBOARD TYPES
// Types for AlfaAdmin dashboard components
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// STAT CARD CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export interface StatCardConfig {
  title: string;
  value: number | string;
  icon: string;
  iconBgColor: string;
  iconColor: string;
  change?: number;
  changeType?: 'increase' | 'decrease' | 'neutral';
  subtitle?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART DATA
// ─────────────────────────────────────────────────────────────────────────────

export interface RoleDistributionData {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface TrendDataPoint {
  date: string;
  attendance: number;
  sessions: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// RECENT ACTIVITIES
// ─────────────────────────────────────────────────────────────────────────────

export type SystemActivityType =
  | 'faculty_created'
  | 'dean_assigned'
  | 'dean_removed'
  | 'user_registered'
  | 'system_update';

export interface SystemActivity {
  id: number;
  type: SystemActivityType;
  title: string;
  description: string;
  timestamp: string;
  actorName?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART COLORS
// ─────────────────────────────────────────────────────────────────────────────

export const CHART_COLORS = {
  primary: '#12A7CD',
  secondary: '#262F59',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  pink: '#ec4899',
};

export const ROLE_COLORS = {
  student: '#12A7CD',
  teacher: '#262F59',
  admin: '#22c55e',
  superAdmin: '#f59e0b',
  alfaAdmin: '#8b5cf6',
};

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVITY TYPE CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const ACTIVITY_TYPE_CONFIG: Record<SystemActivityType, {
  icon: string;
  color: string;
  label: string;
}> = {
  faculty_created: {
    icon: 'Building',
    color: '#22c55e',
    label: 'Fakülte Oluşturuldu',
  },
  dean_assigned: {
    icon: 'UserPlus',
    color: '#12A7CD',
    label: 'Dekan Atandı',
  },
  dean_removed: {
    icon: 'UserMinus',
    color: '#f59e0b',
    label: 'Dekan Kaldırıldı',
  },
  user_registered: {
    icon: 'User',
    color: '#8b5cf6',
    label: 'Kullanıcı Kayıt',
  },
  system_update: {
    icon: 'Settings',
    color: '#6b7280',
    label: 'Sistem Güncellemesi',
  },
};
