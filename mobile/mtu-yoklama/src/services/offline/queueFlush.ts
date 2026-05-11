import { apiClient } from '@services/api/apiClient';
import {
  getQueue,
  removeFromQueue,
  incrementRetries,
  isMaxRetriesReached,
  type QueuedRequest,
} from './offlineQueue';

let isFlushing = false;

/**
 * Network restore tetiklenince offline queue'yu sırayla flush eder.
 * Her request için fresh DPoP proof apiClient interceptor tarafından üretilir
 * (htm/htu/jti/iat re-bound). Idempotency-Key backend tarafında multi-submit'i engeller.
 *
 * Backoff: 2^n × 1s exponential, max 60s, jitter ±20%.
 * Max retry: 5 (offlineQueue.ts). Sonra queue'dan drop edilir + log.
 */
export async function flushQueue(): Promise<{
  succeeded: number;
  failed: number;
  dropped: number;
}> {
  if (isFlushing) {
    return { succeeded: 0, failed: 0, dropped: 0 };
  }
  isFlushing = true;

  let succeeded = 0;
  let failed = 0;
  let dropped = 0;

  try {
    const queue = getQueue();
    for (const item of queue) {
      if (isMaxRetriesReached(item)) {
        removeFromQueue(item.id);
        dropped++;
        continue;
      }

      try {
        await sendQueuedRequest(item);
        removeFromQueue(item.id);
        succeeded++;
      } catch (err) {
        failed++;
        const retries = incrementRetries(item.id);
        if (retries >= 0 && retries < 5) {
          const backoffMs = Math.min(60_000, Math.pow(2, retries) * 1_000);
          const jitter = backoffMs * (0.8 + Math.random() * 0.4);
          await new Promise((resolve) => setTimeout(resolve, jitter));
        }
      }
    }
  } finally {
    isFlushing = false;
  }

  return { succeeded, failed, dropped };
}

async function sendQueuedRequest(item: QueuedRequest): Promise<void> {
  await apiClient.request({
    url: item.endpoint,
    method: item.method,
    data: item.body,
    headers: { 'Idempotency-Key': item.idempotencyKey },
  });
}
