
import { toast } from '@/components/molecules/Toast';
import { DEVICE_ERROR_CODES, type DeviceErrorCode } from '@/types/device.types';

// T+4.1 i18n key'leri locale dosyalarında (errors.device.*) mevcut.
// errorHandler utility hook çağıramaz; component katmanında t() ile gösterim
// için key'ler döndürebilir; şimdilik Türkçe fallback inline tutuluyor.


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


interface ErrorHandlerOptions {

  showToast?: boolean;

  logError?: boolean;

  defaultMessage?: string;

  customMessages?: Record<number, string>;
}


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


const NETWORK_MESSAGES: Record<string, string> = {
  ECONNABORTED: 'İstek zaman aşımına uğradı.',
  ERR_NETWORK: 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.',
  ERR_CANCELED: 'İstek iptal edildi.',
};


/**
 * T+4.1 backend DEVICE_* errorCode → kullanıcı mesajı.
 * i18n key'leri locales'te (errors.device.*) mevcut — UI component'ler t() ile lokalize edebilir.
 * Utility hook çağıramadığı için inline Türkçe fallback'lar burada tutulur.
 */
const DEVICE_ERROR_MESSAGES: Record<DeviceErrorCode, string> = {
  [DEVICE_ERROR_CODES.DEVICE_REQUIRED]: 'Bu işlem için cihaz kaydı gereklidir.',
  [DEVICE_ERROR_CODES.DEVICE_MISMATCH]: 'Bu cihaz, kayıtlı cihazınızla eşleşmiyor.',
  [DEVICE_ERROR_CODES.NO_ACTIVE_DEVICE]: 'Aktif kayıtlı cihazınız yok. Lütfen yeniden giriş yapın.',
  [DEVICE_ERROR_CODES.TOKEN_REVOKED]: 'Oturumunuz iptal edildi. Lütfen tekrar giriş yapın.',
  [DEVICE_ERROR_CODES.TOKEN_VERSION_MISMATCH]: 'Oturum sürümünüz eskimiş. Lütfen tekrar giriş yapın.',
  [DEVICE_ERROR_CODES.PENDING_REQUEST_EXISTS]: 'Zaten bekleyen bir cihaz değişiklik talebiniz var.',
  [DEVICE_ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Çok fazla deneme yaptınız. Lütfen daha sonra tekrar deneyin.',
  [DEVICE_ERROR_CODES.UNAUTHORIZED]: 'Bu işlem için yetkiniz yok.',
};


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

  if (logError) {
    console.error('[API Error]', error);
  }

  let message = defaultMessage;
  let statusCode: number | undefined;

  if (isApiError(error)) {
    if (!error.response) {
      const networkCode = error.code as string;
      message = NETWORK_MESSAGES[networkCode] || 'Sunucuya bağlanılamadı.';
    } else {
      statusCode = error.response.status;
      const data = error.response.data;

      const errorCode = data?.errorCode as DeviceErrorCode | undefined;
      if (errorCode && DEVICE_ERROR_MESSAGES[errorCode]) {
        message = DEVICE_ERROR_MESSAGES[errorCode];
      } else if (data?.error) {
        message = data.error;
      } else if (data?.message) {
        message = data.message;
      } else if (data?.title) {
        message = data.title;
      } else if (data?.errors) {
        const errorMessages = Object.values(data.errors).flat();
        message = errorMessages.join('\n') || message;
      } else {
        message = customMessages[statusCode] || DEFAULT_MESSAGES[statusCode] || defaultMessage;
      }
    }
  } else if (error instanceof Error) {
    message = error.message || defaultMessage;
  }

  if (showToast) {
    const duration = statusCode && statusCode >= 500 ? 6000 : 4000;
    toast.error(message, undefined, duration);
  }

  return message;
}


function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('response' in error || 'request' in error || 'code' in error)
  );
}


export function extractValidationErrors(
  error: ApiError | unknown
): Record<string, string> | null {
  if (!isApiError(error) || !error.response?.data?.errors) {
    return null;
  }

  const errors = error.response.data.errors;
  const result: Record<string, string> = {};

  for (const [field, messages] of Object.entries(errors)) {
    const camelField = field.charAt(0).toLowerCase() + field.slice(1);
    result[camelField] = Array.isArray(messages) ? (messages[0] ?? '') : String(messages);
  }

  return result;
}


export function isAuthError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 401;
}


export function isPermissionError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 403;
}


export function isNotFoundError(error: ApiError | unknown): boolean {
  return isApiError(error) && error.response?.status === 404;
}


export function isValidationError(error: ApiError | unknown): boolean {
  return (
    isApiError(error) &&
    (error.response?.status === 400 || error.response?.status === 422)
  );
}


export function isServerError(error: ApiError | unknown): boolean {
  return (
    isApiError(error) &&
    error.response?.status !== undefined &&
    error.response.status >= 500
  );
}


export function isNetworkError(error: ApiError | unknown): boolean {
  return isApiError(error) && !error.response && !error.request;
}

export default handleApiError;

