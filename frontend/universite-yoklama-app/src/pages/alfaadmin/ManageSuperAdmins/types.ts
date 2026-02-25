// ═══════════════════════════════════════════════════════════════════════════════
// ALFA ADMIN USER MANAGEMENT TYPES
// Unified types for SuperAdmin + Admin + Teacher management
// ═══════════════════════════════════════════════════════════════════════════════

import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// UNIFIED USER
// ─────────────────────────────────────────────────────────────────────────────

export type AlfaUserRole = 'SuperAdmin' | 'Admin' | 'Teacher';

export interface AlfaUnifiedUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: AlfaUserRole;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isActive: boolean;
  promotedDate?: string;
  promotedByName?: string;
  courseCount?: number;
  canPromoteToSuperAdmin?: boolean;
  canPromoteToAdmin?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface AlfaUserFilters {
  search: string;
  role?: AlfaUserRole;
  facultyId?: number;
  isActive?: boolean;
}

export const defaultFilters: AlfaUserFilters = {
  search: '',
  role: undefined,
  facultyId: undefined,
  isActive: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────────────────────

export interface AlfaUserStats {
  totalSuperAdmins: number;
  totalAdmins: number;
  totalTeachers: number;
  activeSuperAdmins: number;
  promotableAdmins: number;
  facultiesWithoutDean: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROLE CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const ROLE_CONFIG: Record<AlfaUserRole, { label: string; variant: 'warning' | 'info' | 'secondary'; color: string }> = {
  SuperAdmin: {
    label: 'Dekan',
    variant: 'warning',
    color: 'gold',
  },
  Admin: {
    label: 'Danışman',
    variant: 'info',
    color: 'navy',
  },
  Teacher: {
    label: 'Öğretmen',
    variant: 'secondary',
    color: 'turquoise',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// STATUS CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const STATUS_CONFIG = {
  active: {
    label: 'Aktif',
    variant: 'success' as const,
  },
  inactive: {
    label: 'Pasif',
    variant: 'error' as const,
  },
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// PROMOTE TO DEAN FORM
// ─────────────────────────────────────────────────────────────────────────────

export const promoteToDeanSchema = z.object({
  facultyId: z.number({
    message: 'Fakülte seçimi zorunludur',
  }).min(1, 'Fakülte seçimi zorunludur'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

export type PromoteToDeanFormData = z.infer<typeof promoteToDeanSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// REMOVE DEAN FORM
// ─────────────────────────────────────────────────────────────────────────────

export const removeDeanSchema = z.object({
  targetDepartmentId: z.number({
    message: 'Hedef bölüm seçimi zorunludur',
  }).min(1, 'Hedef bölüm seçimi zorunludur'),
});

export type RemoveDeanFormData = z.infer<typeof removeDeanSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// REASSIGN DEAN FORM
// ─────────────────────────────────────────────────────────────────────────────

export const reassignDeanSchema = z.object({
  newFacultyId: z.number({
    message: 'Hedef fakülte seçimi zorunludur',
  }).min(1, 'Hedef fakülte seçimi zorunludur'),
});

export type ReassignDeanFormData = z.infer<typeof reassignDeanSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// PROMOTE TEACHER TO ADMIN FORM
// ─────────────────────────────────────────────────────────────────────────────

export const promoteToAdminSchema = z.object({
  departmentId: z.number({
    message: 'Hedef bölüm seçimi zorunludur',
  }).min(1, 'Hedef bölüm seçimi zorunludur'),
});

export type PromoteToAdminFormData = z.infer<typeof promoteToAdminSchema>;
