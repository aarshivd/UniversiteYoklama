// ═══════════════════════════════════════════════════════════════════════════════
// API TYPES - Generic API Response & Request Types
// Backend: ApiResponseDto<T> karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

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
  filePath: string;
  fileName: string;
  fileSize: number;
}
