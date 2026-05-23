

export interface FileUploadConfig {
  maxSizeBytes: number;
  maxFiles: number;
  allowedTypes: string[];
  allowedExtensions: string[];
  acceptAttribute: string;
}


export const EXCUSE_FILE_CONFIG: FileUploadConfig = {
  maxSizeBytes: 20 * 1024 * 1024,
  maxFiles: 5,
  allowedTypes: [
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx'],
  acceptAttribute: '.jpg,.jpeg,.png,.pdf,.doc,.docx',
};


export const DEVICE_CHANGE_FILE_CONFIG: FileUploadConfig = {
  ...EXCUSE_FILE_CONFIG,
  maxFiles: 1,
};


export const PROFILE_PHOTO_CONFIG: FileUploadConfig = {
  maxSizeBytes: 5 * 1024 * 1024,
  maxFiles: 1,
  allowedTypes: ['image/jpeg', 'image/png'],
  allowedExtensions: ['.jpg', '.jpeg', '.png'],
  acceptAttribute: 'image/jpeg,image/png',
};


export function bytesToMB(bytes: number): number {
  return bytes / (1024 * 1024);
}


export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
