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

// Activity type colors
export const activityTypeColors: Record<string, string> = {
  Create: 'text-emerald-400',
  Update: 'text-blue-400',
  Delete: 'text-red-400',
  Login: 'text-mtu-turquoise-400',
  Logout: 'text-mtu-gray-400',
  Approve: 'text-emerald-400',
  Reject: 'text-amber-400',
  Start: 'text-mtu-turquoise-400',
  End: 'text-purple-400',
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
