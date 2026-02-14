import { z } from 'zod';
import type { Semester, CreateSemesterDto, UpdateSemesterDto } from '@/types/semester.types';

// Re-export types
export type { Semester, CreateSemesterDto, UpdateSemesterDto };

// ═══════════════════════════════════════════════════════════════════════════════
// FILTER TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface SemesterFilters {
  search: string;
  status: 'all' | 'Aktif' | 'Gelecek' | 'Geçmiş';
}

// ═══════════════════════════════════════════════════════════════════════════════
// FORM SCHEMAS
// ═══════════════════════════════════════════════════════════════════════════════

// Base schema without refinement (for omit compatibility)
const baseSemesterSchema = z.object({
  name: z.string().min(1, 'Dönem adı gereklidir').max(100, 'En fazla 100 karakter'),
  startDate: z.string().min(1, 'Başlangıç tarihi gereklidir'),
  endDate: z.string().min(1, 'Bitiş tarihi gereklidir'),
  isCurrent: z.boolean().optional(),
});

// Date validation refinement
const dateRefinement = (data: { startDate: string; endDate: string }) =>
  new Date(data.endDate) > new Date(data.startDate);

const dateRefinementConfig = {
  message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
  path: ['endDate'] as const,
};

// Create schema with refinement
export const createSemesterSchema = baseSemesterSchema.refine(dateRefinement, dateRefinementConfig);

export type CreateSemesterFormData = z.infer<typeof createSemesterSchema>;

// Update schema - omit from base, then add refinement
export const updateSemesterSchema = baseSemesterSchema
  .omit({ isCurrent: true })
  .refine(dateRefinement, dateRefinementConfig);

export type UpdateSemesterFormData = z.infer<typeof updateSemesterSchema>;

// ═══════════════════════════════════════════════════════════════════════════════
// FILTER OPTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export const STATUS_OPTIONS = [
  { value: 'all', label: 'Tüm Durumlar' },
  { value: 'Aktif', label: 'Aktif' },
  { value: 'Gelecek', label: 'Gelecek' },
  { value: 'Geçmiş', label: 'Geçmiş' },
];

