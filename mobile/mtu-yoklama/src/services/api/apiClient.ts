import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import PQueue from 'p-queue';
import { Config } from '@constants/config';
import { generateDPoPProof, setDPoPNonce } from '@services/security/dpopProof';
import {
  getAppCheckToken,
  APPCHECK_HEADER,
  PLATFORM_HEADER,
  PLATFORM_VALUE,
} from '@services/security/appCheck';
import { deviceInfoService } from '@services/security/deviceInfo';
import {
  pinnedRequest,
  SslPinningError,
  isPinningEnabled,
  type PinnedHttpMethod,
} from './sslPinning';

interface RetryFlags {
  _dpopRetried?: boolean;
  _appCheckRetried?: boolean;
  _authRetried?: boolean;
}

type RetryConfig = InternalAxiosRequestConfig & RetryFlags;

let pendingLogoutHandler: (() => void) | null = null;
let bearerTokenGetter: () => string | null = () => null;
let refreshTokenHandler: (() => Promise<string | null>) | null = null;

/**
 * T+2.10: Concurrent 401 mutex.
 * Birden fazla istek aynı anda 401 alırsa SADECE BİR refresh çağrısı yapılır,
 * diğerleri aynı Promise'i bekler. refreshTokenHandler null ise refresh skip → logout.
 */
let refreshPromise: Promise<string | null> | null = null;

export function registerAuthHandlers(opts: {
  onUnauthorized: () => void;
  getBearerToken: () => string | null;
  onRefreshToken?: () => Promise<string | null>;
}): void {
  pendingLogoutHandler = opts.onUnauthorized;
  bearerTokenGetter = opts.getBearerToken;
  refreshTokenHandler = opts.onRefreshToken ?? null;
}

/**
 * T+2.10: Token refresh mutex helper.
 * İlk çağrı refreshTokenHandler'ı invoke eder; sonraki concurrent çağrılar aynı Promise'i bekler.
 * refreshTokenHandler null ise (yani auth context refresh tanımlamadıysa) null döner.
 */
async function refreshTokenSafe(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  if (!refreshTokenHandler) return null;

  refreshPromise = (async () => {
    try {
      return await refreshTokenHandler!();
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * SignalR ve diğer modüller için access token erişimi.
 * Auth context yüklendikten sonra registerAuthHandlers çağrıldığında geçerli olur.
 */
export function getAccessToken(): string | null {
  return bearerTokenGetter();
}

function serializeBody(data: unknown): string | undefined {
  if (data == null) return undefined;
  if (typeof data === 'string') return data;
  if (data instanceof FormData || data instanceof URLSearchParams) {
    return data.toString();
  }
  try {
    return JSON.stringify(data);
  } catch {
    return undefined;
  }
}

function flattenHeaders(headers: unknown): Record<string, string> {
  if (!headers || typeof headers !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
    if (value == null) continue;
    if (typeof value === 'object') continue;
    out[key] = String(value);
  }
  return out;
}

const requestQueue = new PQueue({ concurrency: 12, intervalCap: 30, interval: 1000 });

const pinnedAdapter: AxiosAdapter = (config) => requestQueue.add(() => _pinnedAdapterImpl(config)) as Promise<AxiosResponse>;

const _pinnedAdapterImpl: AxiosAdapter = async (config) => {
  const baseURL = config.baseURL ?? '';
  const path = config.url ?? '';
  const url = path.startsWith('http') ? path : `${baseURL}${path}`;
  const rawMethod = (config.method ?? 'GET').toUpperCase();

  if (rawMethod === 'PATCH') {
    throw new AxiosError(
      'PATCH metodu SSL pinning katmanı tarafından desteklenmiyor. PUT veya POST kullanın.',
      'ERR_METHOD_NOT_SUPPORTED',
      config,
      null,
    );
  }

  const supportedMethods: PinnedHttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE'];
  if (!supportedMethods.includes(rawMethod as PinnedHttpMethod)) {
    throw new AxiosError(
      `Desteklenmeyen HTTP metodu: ${rawMethod}`,
      'ERR_METHOD_NOT_SUPPORTED',
      config,
      null,
    );
  }
  const method = rawMethod as PinnedHttpMethod;

  let finalUrl = url;
  if (config.params) {
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(config.params as Record<string, unknown>)) {
      if (v == null) continue;
      usp.append(k, String(v));
    }
    const query = usp.toString();
    if (query) finalUrl += (url.includes('?') ? '&' : '?') + query;
  }

  const headers = flattenHeaders(config.headers);
  const body = ['GET', 'DELETE'].includes(method) ? undefined : serializeBody(config.data);

  const timeoutSeconds = Math.max(1, Math.floor((config.timeout ?? 30000) / 1000));

  try {
    const result = await pinnedRequest(finalUrl, {
      method,
      headers,
      body,
      timeoutInterval: timeoutSeconds,
    });

    const response: AxiosResponse = {
      data: result.data ?? result.bodyString,
      status: result.status,
      statusText: '',
      headers: result.headers,
      config,
      request: null,
    };

    if (result.status >= 200 && result.status < 300) {
      return response;
    }

    throw new AxiosError(
      `Request failed with status code ${result.status}`,
      String(result.status),
      config,
      null,
      response,
    );
  } catch (err) {
    if (err instanceof AxiosError) throw err;
    if (err instanceof SslPinningError) {
      throw new AxiosError(err.message, 'ERR_SSL_PINNING', config, null);
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new AxiosError(message, 'ERR_NETWORK', config, null);
  }
};

export const apiClient = axios.create({
  baseURL: Config.API_BASE_URL,
  timeout: Config.API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
  adapter: pinnedAdapter,
});

export function isSslPinningActive(): boolean {
  return isPinningEnabled();
}

const requestTimings = new Map<string, number>();

apiClient.interceptors.request.use(
  async (config) => {
    const reqId = `${config.method ?? 'GET'}-${config.url ?? ''}-${Date.now()}`;
    (config as typeof config & { _reqId?: string })._reqId = reqId;
    requestTimings.set(reqId, Date.now());

    config.headers[PLATFORM_HEADER] = PLATFORM_VALUE;

    try {
      const telemetry = await deviceInfoService.getTelemetryHeaders();
      Object.assign(config.headers, telemetry);
    } catch {
      // telemetri başarısız olursa sessizce devam et
    }

    // Phase 1: hardware key güvenlik seviyesini her isteğe ekle (telemetri + risk skor).
    // Lazy-load: getDPoPKeyPair zaten cache'li, ek maliyet sıfır.
    try {
      const { getDPoPKeyPair } = await import('@services/security/dpopKeyStore');
      const keyPair = await getDPoPKeyPair();
      config.headers['X-Device-Security-Level'] = keyPair.securityLevel;
      config.headers['X-Device-Hardware-Backed'] = keyPair.isHardwareBacked ? '1' : '0';
    } catch {
      // ilk request DPoP key oluşturmadan önce gelirse skip
    }

    const appCheckToken = await getAppCheckToken();
    if (appCheckToken) {
      config.headers[APPCHECK_HEADER] = appCheckToken;
    }

    const accessToken = bearerTokenGetter();

    try {
      const method = (config.method || 'GET').toUpperCase();
      const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
      const proof = await generateDPoPProof(method, fullUrl, accessToken || undefined);
      config.headers['DPoP'] = proof;
      if (accessToken) {
        config.headers.Authorization = `DPoP ${accessToken}`;
      }
    } catch (err) {
      // Loud failure — eskiden console.warn ile sessizce yutuluyordu, mobile login
      // "DPoP yok" hatası alıyor ama sebebi gizli kalıyordu.
      const errMessage = err instanceof Error ? err.message : String(err);
      const errStack = err instanceof Error ? err.stack : undefined;
      console.error('[API] DPoP proof generation FAILED:', {
        url: config.url,
        error: errMessage,
        stack: errStack,
      });

      // DPoP zorunlu endpoint'lerde isteği gönderme — anlamlı hata fırlat.
      const url = config.url ?? '';
      const dpopRequired =
        url.includes('/auth/login') ||
        url.includes('/auth/bind-device') ||
        url.includes('/auth/webauthn');
      if (dpopRequired) {
        throw new Error(
          'Cihaz güvenlik anahtarı oluşturulamadı. Uygulamayı kapatıp yeniden açın; sorun devam ederse uygulamayı yeniden yükleyin.',
        );
      }

      // Diğer endpoint'ler: Bearer fallback (geriye uyumluluk için)
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    if (__DEV__) {
      console.log(`[API →] ${config.method?.toUpperCase()} ${config.url}`);
    }

    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => {
    const nonce = response.headers['dpop-nonce'];
    if (nonce) setDPoPNonce(nonce);

    if (!__DEV__) {
      try {
        const reqId = (response.config as typeof response.config & { _reqId?: string })._reqId;
        const start = reqId ? requestTimings.get(reqId) : undefined;
        if (start) {
          requestTimings.delete(reqId!);
          const duration = Date.now() - start;
          const endpoint = response.config.url ?? 'unknown';
          import('@sentry/react-native').then(({ metrics }) => {
            metrics?.distribution('api.request.duration', duration, {
              unit: 'millisecond',
              tags: { endpoint, method: response.config.method?.toUpperCase() ?? 'GET', status: String(response.status) },
            } as never);
          }).catch(() => {});
        }
      } catch {
      }
    }

    return response;
  },
  async (error: AxiosError<{ error?: string; message?: string }>) => {
    const original = error.config as RetryConfig | undefined;
    const responseHeaders = error.response?.headers as Record<string, string> | undefined;

    if (responseHeaders?.['dpop-nonce']) {
      setDPoPNonce(responseHeaders['dpop-nonce']);
    }

    const errorCode = (error.response?.data as { error?: string } | undefined)?.error;
    const status = error.response?.status;

    if (status === 401 && errorCode === 'use_dpop_nonce' && original && !original._dpopRetried) {
      original._dpopRetried = true;
      return apiClient(original);
    }

    if (status === 401 && errorCode === 'appcheck_invalid' && original && !original._appCheckRetried) {
      original._appCheckRetried = true;
      const fresh = await getAppCheckToken(true);
      if (fresh) original.headers[APPCHECK_HEADER] = fresh;
      return apiClient(original);
    }

    // T+2.10: 401 → token refresh + retry (concurrent 401'lerde tek refresh çağrısı).
    // Refresh handler tanımlı değilse veya refresh fail ise → logout.
    if (status === 401 && errorCode !== 'use_dpop_nonce' && errorCode !== 'appcheck_invalid' && original && !original._authRetried) {
      original._authRetried = true;
      const newToken = await refreshTokenSafe();
      if (newToken) {
        original.headers.Authorization = `DPoP ${newToken}`;
        return apiClient(original);
      }
      pendingLogoutHandler?.();
    } else if (status === 401 && errorCode !== 'use_dpop_nonce' && errorCode !== 'appcheck_invalid') {
      pendingLogoutHandler?.();
    }

    if (__DEV__) {
      const fullUrl = `${original?.baseURL || ''}${original?.url || ''}`;
      if (error.code === 'ECONNABORTED') {
        console.error(`[API ✗ TIMEOUT] ${fullUrl} — ${Config.API_TIMEOUT}ms aşıldı`);
      } else if (!error.response) {
        console.error(
          `[API ✗ NETWORK] ${fullUrl} — yanıt alınamadı.`,
          `\n  Sebep adayları: backend kapalı, yanlış URL/port, Android cleartext yasağı, firewall.`,
          `\n  Axios kodu: ${error.code ?? 'unknown'}, mesaj: ${error.message}`,
        );
      } else {
        if (status && status >= 400 && status < 500) {
          console.warn('[API ←]', original?.url, status, error.response?.data);
        } else {
          console.error('[API ←]', original?.url, status, error.response?.data);
        }
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
