// ═══════════════════════════════════════════════════════════════════════════════
// USER MANAGEMENT TYPES
// Unified types for merged admin + teacher management (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// UNIFIED USER
// ─────────────────────────────────────────────────────────────────────────────

export interface UnifiedUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: 'Admin' | 'Teacher';
  departmentId?: number;
  departmentName?: string;
  facultyName?: string;
  isActive: boolean;
  isEmailVerified?: boolean;
  createdDate?: string;
  courseCount?: number;
  canPromoteToAdmin?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface UserManagementFilters {
  search: string;
  departmentId?: number;
  role?: 'Admin' | 'Teacher';
  isActive?: boolean;
}

export const defaultFilters: UserManagementFilters = {
  search: '',
  departmentId: undefined,
  role: undefined,
  isActive: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────────────────────

export interface CombinedStats {
  totalAdmins: number;
  activeAdmins: number;
  totalTeachers: number;
  promotableTeachers: number;
  departmentsWithoutAdvisor: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS CONFIG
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

// ─────────────────────────────────────────────────────────────────────────────
// DEPARTMENT OPTION
// ─────────────────────────────────────────────────────────────────────────────

export interface DepartmentOption {
  id: number;
  name: string;
  hasAdvisor: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// PROMOTION FORM
// ─────────────────────────────────────────────────────────────────────────────

export const promoteTeacherSchema = z.object({
  departmentId: z.number({
    message: 'Bölüm seçimi zorunludur',
  }).min(1, 'Bölüm seçimi zorunludur'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

export type PromoteTeacherFormData = z.infer<typeof promoteTeacherSchema>;
