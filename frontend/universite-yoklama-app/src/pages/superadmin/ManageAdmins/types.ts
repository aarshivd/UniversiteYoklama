// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE ADMINS TYPES
// Types for admin management (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import type { UserListItem } from '@/types/user.types';

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminFilters {
  search: string;
  departmentId?: number;
  isActive?: boolean;
}

export const defaultFilters: AdminFilters = {
  search: '',
  departmentId: undefined,
  isActive: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN EXTENDED
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminUser extends UserListItem {
  courseCount?: number;
  studentCount?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminStats {
  total: number;
  active: number;
  inactive: number;
  withDepartment: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS BADGE CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const STATUS_CONFIG = {
  active: {
    label: 'Aktif',
    variant: 'success' as const,
    color: '#22c55e',
  },
  inactive: {
    label: 'Pasif',
    variant: 'error' as const,
    color: '#ef4444',
  },
} as const;
