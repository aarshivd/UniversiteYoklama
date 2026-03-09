import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/utils/constants';
import { generateDPoPProof, setDPoPNonce } from '@/utils/dpopProof';

// ═══════════════════════════════════════════════════════════════════════════════
// API CLIENT - Axios Instance with Interceptors
// ═══════════════════════════════════════════════════════════════════════════════

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5048/api';

// DPoP feature flag — true: DPoP aktif, false: Bearer uyumluluk modu
const DPOP_ENABLED = true;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ═══════════════════════════════════════════════════════════════════════════════
// REQUEST INTERCEPTOR - Add Authorization Token + DPoP Proof
// ═══════════════════════════════════════════════════════════════════════════════

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

    if (config.headers && DPOP_ENABLED) {
      // DPoP proof her zaman gönder — token olmasa bile cihaz kimliği için
      try {
        const method = config.method?.toUpperCase() || 'GET';
        const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
        const proof = await generateDPoPProof(method, fullUrl, token || undefined);

        config.headers['DPoP'] = proof;
        if (token) {
          config.headers.Authorization = `DPoP ${token}`;
        }
      } catch (err) {
        // DPoP proof oluşturulamazsa Bearer fallback (sadece token varsa)
        if (token) {
          console.warn('[DPoP] Proof oluşturulamadı, Bearer kullanılıyor:', err);
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } else if (token && config.headers) {
      // Bearer uyumluluk modu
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
// RESPONSE INTERCEPTOR - Handle Errors, DPoP Nonce & Auto-Logout
// ═══════════════════════════════════════════════════════════════════════════════

apiClient.interceptors.response.use(
  (response) => {
    // DPoP-Nonce header'ını yakala ve sakla
    const dpopNonce = response.headers['dpop-nonce'];
    if (dpopNonce) {
      setDPoPNonce(dpopNonce);
    }

    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`[API Response] ${response.config.url}`, response.data);
    }
    return response;
  },
  async (error: AxiosError<{ message?: string; errorCode?: string; error?: string; error_description?: string; data?: { errorCode?: string; message?: string } }>) => {
    const originalRequest = error.config;

    // Log error in development
    if (import.meta.env.DEV) {
      console.error('[API Response Error]', {
        url: originalRequest?.url,
        status: error.response?.status,
        data: error.response?.data,
      });
    }

    // DPoP-Nonce header'ını hata yanıtlarından da yakala
    if (error.response?.headers?.['dpop-nonce']) {
      setDPoPNonce(error.response.headers['dpop-nonce']);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Blob response'larda error data'yı JSON olarak parse et (DPoP retry için)
    // ─────────────────────────────────────────────────────────────────────────
    let errorData = error.response?.data;
    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        errorData = JSON.parse(text);
      } catch {
        // Binary response — JSON değil, devam et
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 401 + use_dpop_nonce: Server yeni nonce istiyor → 1 retry
    // ─────────────────────────────────────────────────────────────────────────
    if (
      error.response?.status === 401 &&
      (errorData as { error?: string })?.error === 'use_dpop_nonce' &&
      originalRequest &&
      !(originalRequest as InternalAxiosRequestConfig & { _dpopRetried?: boolean })._dpopRetried
    ) {
      (originalRequest as InternalAxiosRequestConfig & { _dpopRetried?: boolean })._dpopRetried = true;
      // Nonce zaten yukarıda set edildi, request'i tekrar dene
      return apiClient(originalRequest);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 401 Unauthorized - Token expired/invalid → Auto logout
    // ─────────────────────────────────────────────────────────────────────────
    if (error.response?.status === 401) {
      // Clear auth data
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      localStorage.removeItem(STORAGE_KEYS.USER);

      // Dispatch auth event for cross-tab sync
      localStorage.setItem(STORAGE_KEYS.AUTH_EVENT, `LOGOUT:${Date.now()}`);

      // Dispatch custom event for same-tab notification (AuthContext listens)
      window.dispatchEvent(
        new CustomEvent('auth:logout', {
          detail: { reason: 'token_expired' },
        })
      );

      return Promise.reject(error);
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
