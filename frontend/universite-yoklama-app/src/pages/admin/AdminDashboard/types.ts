// AdminDashboard Types
// Extended types for admin dashboard page components

import type { ComponentType } from 'react';
import type {
  AdminDepartmentDashboard,
  AdminDepartmentStatistics,
  TodaySession,
  ActivityLog,
  DepartmentStats,
} from '@/types/dashboard.types';

// Re-export base types for convenience
export type {
  AdminDepartmentDashboard,
  AdminDepartmentStatistics,
  TodaySession,
  ActivityLog,
  DepartmentStats,
};

// Extended pending items for dashboard
export interface PendingItemsData {
  pendingExcuses: number;
  pendingDeviceRequests: number;
  scheduleConflicts: number;
}

// Stats card configuration
export interface StatCardConfig {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ComponentType<{ className?: string }>;
  variant: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange';
  trend?: {
    value: number;
    label: string;
  };
}

// Department stat for chart
export interface DepartmentStatItem {
  departmentId: number;
  departmentName: string;
  studentCount: number;
  teacherCount: number;
  courseCount: number;
  attendanceRate: number;
}

// Activity type colors (MTU brand palette)
export const activityTypeColors: Record<string, string> = {
  Create: 'text-mtu-turquoise-500',
  Update: 'text-mtu-navy-400',
  Delete: 'text-mtu-orange-500',
  Login: 'text-mtu-turquoise-400',
  Logout: 'text-mtu-gray-400',
  Approve: 'text-mtu-gold-500',
  Reject: 'text-mtu-orange-500',
  Start: 'text-mtu-turquoise-400',
  End: 'text-mtu-navy-400',
};

// Activity type icon container gradient backgrounds
export const activityTypeBgColors: Record<string, string> = {
  Create: 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10',
  Update: 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10',
  Delete: 'bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10',
  Login: 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10',
  Logout: 'bg-linear-to-br from-mtu-gray-100 to-mtu-gray-50 dark:from-mtu-gray-500/20 dark:to-mtu-gray-400/10',
  Approve: 'bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10',
  Reject: 'bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10',
  Start: 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10',
  End: 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10',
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
  Start: 'Play',
  End: 'Square',
};
