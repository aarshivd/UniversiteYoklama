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

export interface PaginationParams {
  page: number;
  pageSize: number;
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

export function isApiError(error: unknown): error is { response: { data: ApiErrorData } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as Record<string, unknown>).response === 'object'
  );
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    return error.response.data.message || error.response.data.error || 'Beklenmeyen bir hata oluştu.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Beklenmeyen bir hata oluştu.';
}
