// ═══════════════════════════════════════════════════════════════════════════════
// ERROR HANDLER UTILITY
// Centralized API error handling with Turkish messages
// ═══════════════════════════════════════════════════════════════════════════════

import { toast } from '@/components/molecules/Toast';

/**
 * API Error interface
 */
interface ApiError {
  response?: {
    status: number;
    data?: {
      message?: string;
      error?: string;
      errors?: Record<string, string[]>;
      errorCode?: string;
      title?: string;
    };
  };
  message?: string;
  code?: string;
  request?: unknown;
}

/**
 * Error handler options
 */
interface ErrorHandlerOptions {
  /** Whether to show a toast notification */
  showToast?: boolean;
  /** Whether to log the error to console (only in development) */
  logError?: boolean;
  /** Default message if no specific message is found */
  defaultMessage?: string;
  /** Custom messages for specific status codes */
  customMessages?: Record<number, string>;
}

/**
 * Default Turkish messages for HTTP status codes
 */
const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Geçersiz istek. Lütfen girdiğiniz bilgileri kontrol edin.',
  401: 'Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.',
  403: 'Bu işlem için yetkiniz bulunmuyor.',
  404: 'İstenen kaynak bulunamadı.',
  405: 'Bu işlem yöntemi desteklenmiyor.',
  408: 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.',
  409: 'Bu işlem çakışma yaratıyor. Lütfen verileri kontrol edin.',
  410: 'İstenen kaynak artık mevcut değil.',
  413: 'Gönderilen veri çok büyük.',
  415: 'Desteklenmeyen dosya formatı.',
  422: 'Gönderilen veriler geçersiz.',
  429: 'Çok fazla istek gönderdiniz. Lütfen bir süre bekleyin.',
  500: 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.',
  502: 'Sunucu şu anda ulaşılamaz durumda.',
  503: 'Sunucu bakımda. Lütfen daha sonra tekrar deneyin.',
  504: 'Sunucu yanıt vermedi. Lütfen tekrar deneyin.',
};

/**
 * Network error messages
 */
const NETWORK_MESSAGES: Record<string, string> = {
  ECONNABORTED: 'İstek zaman aşımına uğradı.',
  ERR_NETWORK: 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.',
  ERR_CANCELED: 'İstek iptal edildi.',
};

/**
 * Handles API errors and returns a user-friendly message
 */
export function handleApiError(
  error: ApiError | Error | unknown,
  options: ErrorHandlerOptions = {}
): string {
  const {
    showToast = true,
    logError = import.meta.env.DEV,
    defaultMessage = 'Bir hata oluştu. Lütfen tekrar deneyin.',
    customMessages = {},
  } = options;

  // Log error in development
  if (logError) {
    console.error('[API Error]', error);
  }

  let message = defaultMessage;
  let statusCode: number | undefined;

  // Handle Axios/fetch errors
  if (isApiError(error)) {
    // No response - network error
    if (!error.response) {
      const networkCode = error.code as string;
      message = NETWORK_MESSAGES[networkCode] || 'Sunucuya bağlanılamadı.';
    } else {
      statusCode = error.response.status;
      const data = error.response.data;

      // Try to get message from response
      if (data?.error) {
        message = data.error;
      } else if (data?.message) {
        message = data.message;
      } else if (data?.title) {
        message = data.title;
      } else if (data?.errors) {
        // Handle validation errors
        const errorMessages = Object.values(data.errors).flat();
        message = errorMessages.join('\n') || message;
      } else {
        // Use custom message or default for status code
        message = customMessages[statusCode] || DEFAULT_MESSAGES[statusCode] || defaultMessage;
      }
    }
  } else if (error instanceof Error) {
    message = error.message || defaultMessage;
  }

  // Show toast notification
  if (showToast) {
    const duration = statusCode && statusCode >= 500 ? 6000 : 4000;
    toast.error(message, undefined, duration);
  }

  return message;
}

/**
 * Type guard for API errors
 */
function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('response' in error || 'request' in error || 'code' in error)
  );
}

/**
 * Extract validation errors from API response
 */
export function extractValidationErrors(
  error: ApiError | unknown
): Record<string, string> | null {
  if (!isApiError(error) || !error.response?.data?.errors) {
    return null;
  }

  const errors = error.response.data.errors;
  const result: Record<string, string> = {};

  for (const [field, messages] of Object.entries(errors)) {
    // Convert to camelCase for React Hook Form
    const camelField = field.charAt(0).toLowerCase() + field.slice(1);
    result[camelField] = Array.isArray(messages) ? (messages[0] ?? '') : String(messages);
  }

  return result;
}

/**
 * Check if error is an authentication error
 */
export function isAuthError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 401;
}

/**
 * Check if error is a permission error
 */
export function isPermissionError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 403;
}

/**
 * Check if error is a not found error
 */
export function isNotFoundError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 404;
}

/**
 * Check if error is a validation error
 */
export function isValidationError(error: ApiError | unknown): boolean {
  return (
    isApiError(error) &&
    (error.response?.status === 400 || error.response?.status === 422)
  );
}

/**
 * Check if error is a server error
 */
export function isServerError(error: ApiError | unknown): boolean {
  return (
    isApiError(error) &&
    error.response?.status !== undefined &&
    error.response.status >= 500
  );
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: ApiError | unknown): boolean {
  return isApiError(error) && !error.response && !error.request;
}

export default handleApiError;
