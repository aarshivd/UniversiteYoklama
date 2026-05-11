import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/utils/constants';
import { generateDPoPProof, setDPoPNonce } from '@/utils/dpopProof';
import { detectClientPlatform } from '@/utils/platformDetection';

type RetryConfig = InternalAxiosRequestConfig & {
  _dpopRetried?: boolean;
  _refreshRetried?: boolean;
};


const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5048/api';

const DPOP_ENABLED = true;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let pendingRequests: Array<(token: string | null) => void> = [];

async function tryRefreshAccessToken(): Promise<string | null> {
  try {
    const refreshClient = axios.create({
      baseURL: API_BASE_URL,
      timeout: 15000,
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' },
    });

    const url = `${API_BASE_URL}/auth/refresh`;
    const dpopProof = await generateDPoPProof('POST', url, undefined);

    const { data } = await refreshClient.post<{ data?: { accessToken?: string } }>(
      '/auth/refresh',
      null,
      { headers: { DPoP: dpopProof } }
    );

    const newToken = data?.data?.accessToken ?? null;
    if (newToken) {
      sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newToken);
    }
    return newToken;
  } catch {
    return null;
  }
}

export async function refreshSession(): Promise<boolean> {
  const token = await tryRefreshAccessToken();
  return token !== null;
}


apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token =
      sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
      localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

    if (config.headers) {
      config.headers['X-Client-Platform'] = detectClientPlatform();
    }

    if (config.headers && DPOP_ENABLED) {
      try {
        const method = config.method?.toUpperCase() || 'GET';
        const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
        const proof = await generateDPoPProof(method, fullUrl, token || undefined);

        config.headers['DPoP'] = proof;
        if (token) {
          config.headers.Authorization = `DPoP ${token}`;
        }
      } catch (err) {
        if (token) {
          console.warn('[DPoP] Proof oluşturulamadı, Bearer kullanılıyor:', err);
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } else if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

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


apiClient.interceptors.response.use(
  (response) => {
    const dpopNonce = response.headers['dpop-nonce'];
    if (dpopNonce) {
      setDPoPNonce(dpopNonce);
    }

    if (import.meta.env.DEV) {
      console.log(`[API Response] ${response.config.url}`, response.data);
    }
    return response;
  },
  async (error: AxiosError<{ message?: string; errorCode?: string; error?: string; error_description?: string; data?: { errorCode?: string; message?: string } }>) => {
    const originalRequest = error.config;

    if (import.meta.env.DEV) {
      console.error('[API Response Error]', {
        url: originalRequest?.url,
        status: error.response?.status,
        data: error.response?.data,
      });
    }

    if (error.response?.headers?.['dpop-nonce']) {
      setDPoPNonce(error.response.headers['dpop-nonce']);
    }

    let errorData = error.response?.data;
    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        errorData = JSON.parse(text);
      } catch {
      }
    }

    if (
      error.response?.status === 401 &&
      (errorData as { error?: string })?.error === 'use_dpop_nonce' &&
      originalRequest &&
      !(originalRequest as RetryConfig)._dpopRetried
    ) {
      (originalRequest as RetryConfig)._dpopRetried = true;
      return apiClient(originalRequest);
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !(originalRequest as RetryConfig)._refreshRetried &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      (originalRequest as RetryConfig)._refreshRetried = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingRequests.push((token) => {
            if (token && originalRequest.headers) {
              originalRequest.headers.Authorization = `DPoP ${token}`;
              resolve(apiClient(originalRequest));
            } else {
              reject(error);
            }
          });
        });
      }

      isRefreshing = true;
      try {
        const newToken = await tryRefreshAccessToken();
        const queue = pendingRequests;
        pendingRequests = [];
        queue.forEach((cb) => cb(newToken));

        if (newToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `DPoP ${newToken}`;
          return apiClient(originalRequest);
        }
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status === 401) {
      const errCode = (errorData as { errorCode?: string } | undefined)?.errorCode;

      if (errCode === 'TOKEN_VERSION_MISMATCH') {
        window.dispatchEvent(new CustomEvent('token-version-mismatch'));
        return Promise.reject(error);
      }

      sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      sessionStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRES_AT);
      localStorage.removeItem(STORAGE_KEYS.USER);

      localStorage.setItem(STORAGE_KEYS.AUTH_EVENT, `LOGOUT:${Date.now()}`);

      window.dispatchEvent(
        new CustomEvent('auth:logout', {
          detail: { reason: 'token_expired' },
        })
      );

      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);


export default apiClient;

