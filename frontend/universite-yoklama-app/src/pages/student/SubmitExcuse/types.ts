// SubmitExcuse Page Types

// Re-export schema and types for convenience
export { submitExcuseSchema, type SubmitExcuseFormData as ExcuseFormData } from '@/utils/validators';
export type { ExcusableAttendance } from '@/types/excuse.types';

// File upload configuration constants
export const EXCUSE_FILE_CONFIG = {
  allowedTypes: [
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ] as const,
  allowedExtensions: '.jpg,.jpeg,.png,.pdf,.doc,.docx',
  maxSizeBytes: 10 * 1024 * 1024,
  maxSizeMB: 10,
} as const;

// Upload states
export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadedFile {
  readonly file: File;
  readonly filePath: string;
  readonly fileName: string;
  readonly fileSize: number;
  readonly status: UploadStatus;
  readonly error?: string;
}

// Form submission states
export type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface SubmitState {
  readonly status: SubmitStatus;
  readonly error?: string;
}
