
import type { AxiosError } from 'axios';


export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}


export interface ApiErrorData {
  success: false;
  message?: string;
  error?: string;
  errorCode?: string;
  deviceChangeAllowed?: boolean;
}


export type ApiError = AxiosError<ApiErrorData>;


export function isApiError(error: unknown): error is ApiError {
  return (
    error !== null &&
    typeof error === 'object' &&
    'isAxiosError' in error &&
    (error as { isAxiosError: boolean }).isAxiosError === true
  );
}


export function getErrorMessage(error: unknown, defaultMessage = 'Bir hata oluştu'): string {
  if (isApiError(error)) {
    return error.response?.data?.error || error.response?.data?.message || error.message || defaultMessage;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return defaultMessage;
}


export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}


export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}


export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
}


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


export interface BulkOperationResult {
  totalRows: number;
  successCount: number;
  failCount: number;
  messages: string[];
}


export interface FileUploadResponse {
  fileId: number;
  fileName: string;
  fileSize: number;
}

