// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE FACULTIES TYPES
// Types for faculty management (AlfaAdmin)
// ═══════════════════════════════════════════════════════════════════════════════

import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface FacultyFilters {
  search: string;
  hasDean?: boolean;
}

export const defaultFilters: FacultyFilters = {
  search: '',
  hasDean: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────────────────────

export interface FacultyStats {
  total: number;
  withDean: number;
  withoutDean: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// FORM SCHEMAS
// ─────────────────────────────────────────────────────────────────────────────

export const createFacultySchema = z.object({
  name: z.string().min(3, 'En az 3 karakter').max(100, 'En fazla 100 karakter'),
  code: z.string().max(20, 'En fazla 20 karakter').regex(/^[A-Z0-9-_]*$/, 'Sadece büyük harf, rakam, - ve _ karakterleri kullanılabilir').optional().or(z.literal('')),
});

export const updateFacultySchema = createFacultySchema;

export type CreateFacultyFormData = z.infer<typeof createFacultySchema>;
export type UpdateFacultyFormData = z.infer<typeof updateFacultySchema>;

// ─────────────────────────────────────────────────────────────────────────────
// DEAN ASSIGNMENT
// ─────────────────────────────────────────────────────────────────────────────

export const assignDeanSchema = z.object({
  superAdminId: z.number({
    required_error: 'Dekan seçimi zorunludur',
  }).min(1, 'Dekan seçimi zorunludur'),
});

export type AssignDeanFormData = z.infer<typeof assignDeanSchema>;
