
export { submitExcuseSchema, type SubmitExcuseFormData as ExcuseFormData } from '@/utils/validators';
export type { ExcusableAttendance } from '@/types/excuse.types';

export const EXCUSE_FILE_CONFIG = {
  allowedTypes: [
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ] as const,
  allowedExtensions: '.jpg,.jpeg,.png,.pdf,.doc,.docx',
  maxSizeBytes: 20 * 1024 * 1024,
  maxSizeMB: 20,
  maxFiles: 5,
} as const;

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadedFile {
  readonly file: File;
  readonly fileId: number;
  readonly fileName: string;
  readonly fileSize: number;
  readonly status: UploadStatus;
  readonly error?: string;
}

export type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface SubmitState {
  readonly status: SubmitStatus;
  readonly error?: string;
}

