// ═══════════════════════════════════════════════════════════════════════════════
// API TYPES - Generic API Response & Request Types
// Backend: ApiResponseDto<T> karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

import type { AxiosError } from 'axios';

/**
 * Generic API Response wrapper
 * Backend ApiResponseDto<T> ile uyumlu
 */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

/**
 * Standard API error response from backend
 */
export interface ApiErrorData {
  success: false;
  message?: string;
  error?: string;
  errorCode?: string;
  deviceChangeAllowed?: boolean;
}

/**
 * Typed Axios error for our API
 */
export type ApiError = AxiosError<ApiErrorData>;

/**
 * Type guard for API errors
 */
export function isApiError(error: unknown): error is ApiError {
  return (
    error !== null &&
    typeof error === 'object' &&
    'isAxiosError' in error &&
    (error as { isAxiosError: boolean }).isAxiosError === true
  );
}

/**
 * Extract error message from any error type
 */
export function getErrorMessage(error: unknown, defaultMessage = 'Bir hata oluştu'): string {
  if (isApiError(error)) {
    return error.response?.data?.error || error.response?.data?.message || error.message || defaultMessage;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return defaultMessage;
}

/**
 * Sayfalama parametreleri
 */
export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Sayfalı yanıt wrapper'ı
 */
export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Tarih aralığı filtresi
 */
export interface DateRangeFilter {
  startDate?: string; // ISO format: YYYY-MM-DD
  endDate?: string;   // ISO format: YYYY-MM-DD
}

/**
 * Genel rapor filtresi
 * @deprecated Bu tip report.types.ts'de tanımlı. O dosyadaki ReportFilter'ı kullanın.
 * NOT: index.ts bu tipi export etmiyor, report.types.ts'deki kullanılıyor.
 */
export interface ReportFilter extends DateRangeFilter {
  courseId?: number;
  studentId?: number;
  teacherId?: number;
  departmentId?: number;
  facultyId?: number;
  classroomId?: number;
  sessionType?: 'Theoretical' | 'Practical';
  status?: string;
}

/**
 * Audit log filtresi
 */
export interface AuditLogFilter extends PaginationParams {
  userId?: number;
  departmentId?: number;
  facultyId?: number;
  action?: string;
  startDate?: string;
  endDate?: string;
  isSuccess?: boolean;
  searchTerm?: string;
}

/**
 * Toplu işlem sonucu
 */
export interface BulkOperationResult {
  totalRows: number;
  successCount: number;
  failCount: number;
  messages: string[];
}

/**
 * Dosya yükleme yanıtı
 */
export interface FileUploadResponse {
  fileId: number;
  fileName: string;
  fileSize: number;
}
