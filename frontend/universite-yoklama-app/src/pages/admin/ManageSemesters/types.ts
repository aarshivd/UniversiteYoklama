import { z } from 'zod';
import type { Semester, CreateSemesterDto, UpdateSemesterDto } from '@/types/semester.types';
import { Term, InstructionType } from '@/types/semester.types';

export type { Semester, CreateSemesterDto, UpdateSemesterDto };


export interface SemesterFilters {
  search: string;
  status: 'all' | 'Aktif' | 'Gelecek' | 'Geçmiş';
}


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

  // F5 fix: Yoklama-odaklı yeni alanlar
  term: z.nativeEnum(Term).default(Term.Fall),
  instructionType: z.nativeEnum(InstructionType).default(InstructionType.Regular),
  teachingWeeks: z.number().int().min(5, 'En az 5 hafta').max(20, 'En fazla 20 hafta').default(14),
});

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

  const validateExamRange = (
    startKey: keyof ExamDateFields,
    endKey: keyof ExamDateFields,
    label: string,
  ) => {
    const start = data[startKey];
    const end = data[endKey];
    const hasStart = !!start;
    const hasEnd = !!end;

    if (hasStart !== hasEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} başlangıç ve bitiş tarihleri birlikte girilmelidir`,
        path: [endKey],
      });
      return;
    }

    if (!hasStart || !hasEnd) return;

    if (new Date(end!) <= new Date(start!)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} bitiş tarihi başlangıç tarihinden sonra olmalıdır`,
        path: [endKey],
      });
    }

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

// F5 fix: Sınav sıralama validation (yoklama-odaklı)
const yoklamaValidation = (data: { startDate: string; endDate: string;
  midtermEndDate?: string; finalStartDate?: string; finalEndDate?: string; makeupStartDate?: string;
}, ctx: z.RefinementCtx) => {
  if (data.midtermEndDate && data.finalStartDate
    && new Date(data.midtermEndDate) > new Date(data.finalStartDate)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Vize bitişi finalden önce olmalı',
      path: ['finalStartDate'],
    });
  }
  if (data.finalEndDate && data.makeupStartDate
    && new Date(data.finalEndDate) > new Date(data.makeupStartDate)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Final bitişi bütünlemeden önce olmalı',
      path: ['makeupStartDate'],
    });
  }
};

const dateRefinement = (data: { startDate: string; endDate: string }) =>
  new Date(data.endDate) > new Date(data.startDate);

const dateRefinementConfig = {
  message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
  path: ['endDate'],
};

export const createSemesterSchema = baseSemesterSchema
  .refine(dateRefinement, dateRefinementConfig)
  .superRefine(examDateValidation)
  .superRefine(yoklamaValidation);

export type CreateSemesterFormData = z.infer<typeof createSemesterSchema>;

export const updateSemesterSchema = baseSemesterSchema
  .omit({ isCurrent: true })
  .refine(dateRefinement, dateRefinementConfig)
  .superRefine(examDateValidation)
  .superRefine(yoklamaValidation);

export type UpdateSemesterFormData = z.infer<typeof updateSemesterSchema>;


export const STATUS_OPTIONS = [
  { value: 'all', label: 'Tüm Durumlar' },
  { value: 'Aktif', label: 'Aktif' },
  { value: 'Gelecek', label: 'Gelecek' },
  { value: 'Geçmiş', label: 'Geçmiş' },
];


