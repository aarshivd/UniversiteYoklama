import { fetch as pinnedFetch } from 'react-native-ssl-pinning';

const PROD_CERTS = ['api-prod', 'api-prod-backup'];
const isProd = !__DEV__;

export type PinnedHttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface PinnedRequestOptions {
  method: PinnedHttpMethod;
  headers?: Record<string, string>;
  body?: string;
  timeoutInterval?: number;
}

export interface PinnedResponse {
  status: number;
  headers: Record<string, string>;
  bodyString: string;
  data: unknown;
}

export class SslPinningError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'SslPinningError';
  }
}

function normalizeHeaders(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (value == null) continue;
    out[key.toLowerCase()] = Array.isArray(value) ? value.join(', ') : String(value);
  }
  return out;
}

function tryParseJson(body: string): unknown {
  if (!body) return null;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

export async function pinnedRequest(
  url: string,
  options: PinnedRequestOptions,
): Promise<PinnedResponse> {
  if (!isProd) {
    const res = await fetch(url, {
      method: options.method,
      headers: options.headers,
      body: options.body,
    });
    const text = await res.text();
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });
    return {
      status: res.status,
      headers,
      bodyString: text,
      data: tryParseJson(text),
    };
  }

  try {
    const result = await pinnedFetch(url, {
      method: options.method,
      headers: options.headers ?? {},
      body: options.body,
      timeoutInterval: options.timeoutInterval ?? 30,
      sslPinning: { certs: PROD_CERTS },
    });

    const bodyString = (result as { bodyString?: string }).bodyString ?? '';
    return {
      status: result.status,
      headers: normalizeHeaders((result as { headers?: unknown }).headers),
      bodyString,
      data: tryParseJson(bodyString),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      /SSL|certificate|pin|trust/i.test(message)
    ) {
      throw new SslPinningError(
        `SSL pin doğrulaması başarısız: ${message}. MITM saldırısı şüphesi veya geçersiz sertifika.`,
        err,
      );
    }
    throw err;
  }
}

export function isPinningEnabled(): boolean {
  return isProd;
}
