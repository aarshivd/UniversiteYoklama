// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE DEPARTMENTS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

import { z } from 'zod';
import type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from '@/types/faculty.types';

// Re-export base types
export type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
};

// ─────────────────────────────────────────────────────────────────────────────
// FILTERS
// ─────────────────────────────────────────────────────────────────────────────

export interface DepartmentFilters {
  search: string;
  isActive?: boolean;
  hasAdvisor?: boolean;
}

export const defaultFilters: DepartmentFilters = {
  search: '',
  isActive: undefined,
  hasAdvisor: undefined,
};

// ─────────────────────────────────────────────────────────────────────────────
// ZOD SCHEMAS
// ─────────────────────────────────────────────────────────────────────────────

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .min(3, 'Bölüm adı en az 3 karakter olmalıdır')
    .max(100, 'Bölüm adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Bölüm kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9-_]*$/, 'Sadece büyük harf, rakam, tire ve alt çizgi kullanılabilir')
    .optional()
    .or(z.literal('')),
});

export const updateDepartmentSchema = z.object({
  name: z
    .string()
    .min(3, 'Bölüm adı en az 3 karakter olmalıdır')
    .max(100, 'Bölüm adı en fazla 100 karakter olabilir'),
  code: z
    .string()
    .max(20, 'Bölüm kodu en fazla 20 karakter olabilir')
    .regex(/^[A-Z0-9-_]*$/, 'Sadece büyük harf, rakam, tire ve alt çizgi kullanılabilir')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean(),
});

export type CreateDepartmentFormData = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentFormData = z.infer<typeof updateDepartmentSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// STATUS OPTIONS
// ─────────────────────────────────────────────────────────────────────────────

export const STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];

export const ADVISOR_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'has', label: 'Danışmanı Var' },
  { value: 'none', label: 'Danışmanı Yok' },
];
