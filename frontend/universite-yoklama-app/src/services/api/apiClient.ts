import axios, { AxiosError } from 'axios';
import { STORAGE_KEYS } from '@/utils/constants';

// ═══════════════════════════════════════════════════════════════════════════════
// API CLIENT - Axios Instance with Interceptors
// ═══════════════════════════════════════════════════════════════════════════════

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5053/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ═══════════════════════════════════════════════════════════════════════════════
// REQUEST INTERCEPTOR - Add Authorization Token
// ═══════════════════════════════════════════════════════════════════════════════

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, config.data);
    }

    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// RESPONSE INTERCEPTOR - Handle Errors & Auto-Logout
// ═══════════════════════════════════════════════════════════════════════════════

apiClient.interceptors.response.use(
  (response) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`[API Response] ${response.config.url}`, response.data);
    }
    return response;
  },
  async (error: AxiosError<{ message?: string; errorCode?: string; deviceChangeAllowed?: boolean }>) => {
    const originalRequest = error.config;

    // Log error in development
    if (import.meta.env.DEV) {
      console.error('[API Response Error]', {
        url: originalRequest?.url,
        status: error.response?.status,
        data: error.response?.data,
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 401 Unauthorized - Token expired/invalid → Auto logout
    // ─────────────────────────────────────────────────────────────────────────
    if (error.response?.status === 401) {
      // Clear auth data
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);

      // Redirect to login (only if not already on auth page)
      if (!window.location.pathname.startsWith('/auth') && !window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }

      return Promise.reject(error);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 403 Forbidden with DEVICE_MISMATCH - Student device error
    // ─────────────────────────────────────────────────────────────────────────
    if (error.response?.status === 403 && error.response?.data?.errorCode === 'DEVICE_MISMATCH') {
      return Promise.reject({
        ...error,
        isDeviceMismatch: true,
        deviceChangeAllowed: error.response?.data?.deviceChangeAllowed || false,
        message: error.response?.data?.message || 'Cihaz eşleşmiyor',
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Other errors - Pass through
    // ─────────────────────────────────────────────────────────────────────────
    return Promise.reject(error);
  }
);

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

export default apiClient;
