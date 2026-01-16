// SubmitExcuse Page Types

import { z } from 'zod';
import type { ExcusableAttendance } from '@/types/excuse.types';

// Re-export for convenience
export type { ExcusableAttendance };

// Form validation schema
export const excuseFormSchema = z.object({
  attendanceRecordId: z.number({
    required_error: 'Lütfen bir oturum seçiniz',
    invalid_type_error: 'Lütfen geçerli bir oturum seçiniz',
  }),
  reason: z
    .string()
    .min(10, 'Mazeret açıklaması en az 10 karakter olmalıdır')
    .max(500, 'Mazeret açıklaması en fazla 500 karakter olabilir'),
  filePath: z.string().optional(),
});

export type ExcuseFormData = z.infer<typeof excuseFormSchema>;

// Upload states
export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadedFile {
  file: File;
  filePath: string;
  fileName: string;
  fileSize: number;
  status: UploadStatus;
  error?: string;
}

// Form submission states
export type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface SubmitState {
  status: SubmitStatus;
  error?: string;
}
