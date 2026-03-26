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
  midtermStartDate: z.string().optional(),
  midtermEndDate: z.string().optional(),
  finalStartDate: z.string().optional(),
  finalEndDate: z.string().optional(),
  makeupStartDate: z.string().optional(),
  makeupEndDate: z.string().optional(),
});

// Exam date validation helper for superRefine
type ExamDateFields = {
  startDate: string;
  endDate: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
};

const examDateValidation = (data: ExamDateFields, ctx: z.RefinementCtx) => {
  const semStart = new Date(data.startDate);
  const semEnd = new Date(data.endDate);

  // Helper: validate a single exam date range pair
  const validateExamRange = (
    startKey: keyof ExamDateFields,
    endKey: keyof ExamDateFields,
    label: string,
  ) => {
    const start = data[startKey];
    const end = data[endKey];
    const hasStart = !!start;
    const hasEnd = !!end;

    // Both or neither
    if (hasStart !== hasEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} başlangıç ve bitiş tarihleri birlikte girilmelidir`,
        path: [endKey],
      });
      return;
    }

    if (!hasStart || !hasEnd) return;

    // End > Start
    if (new Date(end!) <= new Date(start!)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} bitiş tarihi başlangıç tarihinden sonra olmalıdır`,
        path: [endKey],
      });
    }

    // Within semester range
    if (new Date(start!) < semStart || new Date(end!) > semEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} tarihleri dönem tarihleri aralığında olmalıdır`,
        path: [startKey],
      });
    }
  };

  validateExamRange('midtermStartDate', 'midtermEndDate', 'Vize');
  validateExamRange('finalStartDate', 'finalEndDate', 'Final');
  validateExamRange('makeupStartDate', 'makeupEndDate', 'Bütünleme');
};

// Date validation refinement
const dateRefinement = (data: { startDate: string; endDate: string }) =>
  new Date(data.endDate) > new Date(data.startDate);

const dateRefinementConfig = {
  message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
  path: ['endDate'],
};

// Create schema with refinement
export const createSemesterSchema = baseSemesterSchema
  .refine(dateRefinement, dateRefinementConfig)
  .superRefine(examDateValidation);

export type CreateSemesterFormData = z.infer<typeof createSemesterSchema>;

// Update schema - omit from base, then add refinement
export const updateSemesterSchema = baseSemesterSchema
  .omit({ isCurrent: true })
  .refine(dateRefinement, dateRefinementConfig)
  .superRefine(examDateValidation);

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

