// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTE TEACHERS TYPES
// Types for teacher promotion management (SuperAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import { z } from 'zod';
import type { FacultyTeacher } from '@/types/admin.types';

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface TeacherFilters {
  search: string;
  departmentId?: number;
}

export const defaultFilters: TeacherFilters = {
  search: '',
  departmentId: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────────────────────

export interface PromotionStats {
  totalPromotable: number;
  byDepartment: { [departmentId: number]: number };
}

// ─────────────────────────────────────────────────────────────────────────────
// PROMOTION FORM
// ─────────────────────────────────────────────────────────────────────────────

export const promoteTeacherSchema = z.object({
  departmentId: z.number({
    required_error: 'Bölüm seçimi zorunludur',
  }).min(1, 'Bölüm seçimi zorunludur'),
  note: z.string().max(500, 'Not en fazla 500 karakter olabilir').optional(),
});

export type PromoteTeacherFormData = z.infer<typeof promoteTeacherSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// EXTENDED TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface PromotableTeacher extends FacultyTeacher {
  totalStudents?: number;
  attendanceRate?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// DEPARTMENT WITHOUT ADVISOR
// ─────────────────────────────────────────────────────────────────────────────

export interface DepartmentOption {
  id: number;
  name: string;
  hasAdvisor: boolean;
}
