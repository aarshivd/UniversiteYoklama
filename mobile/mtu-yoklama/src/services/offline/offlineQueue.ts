import { MMKV } from 'react-native-mmkv';

/**
 * MMKV-backed offline request kuyruğu.
 * Yoklama submit gibi offline-safe POST'ları queue'lar, network sağlandığında flush eder.
 * Backend Idempotency-Key header'ı ile multi-submit safe.
 *
 * Storage: encrypted MMKV (EXPO_PUBLIC_MMKV_KEY ile).
 * Max queue size: 50 entry — taşma durumunda FIFO drop + warn.
 */
const QUEUE_KEY = 'queue';
const MAX_QUEUE_SIZE = 50;
const MAX_RETRIES = 5;

const queueStorage = new MMKV({
  id: 'offline-queue',
  encryptionKey: process.env.EXPO_PUBLIC_MMKV_KEY || 'fallback-dev-only',
});

export interface QueuedRequest {
  id: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body: unknown;
  idempotencyKey: string;
  queuedAt: number;
  retries: number;
}

export function getQueue(): QueuedRequest[] {
  const raw = queueStorage.getString(QUEUE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueuedRequest[];
  } catch {
    queueStorage.delete(QUEUE_KEY);
    return [];
  }
}

function setQueue(queue: QueuedRequest[]): void {
  queueStorage.set(QUEUE_KEY, JSON.stringify(queue));
}

export function enqueueRequest(req: Omit<QueuedRequest, 'queuedAt' | 'retries'>): boolean {
  const queue = getQueue();
  if (queue.length >= MAX_QUEUE_SIZE) {
    // FIFO drop — en eski entry'i çıkar
    queue.shift();
  }
  queue.push({ ...req, queuedAt: Date.now(), retries: 0 });
  setQueue(queue);
  return true;
}

export function removeFromQueue(id: string): void {
  const queue = getQueue().filter((r) => r.id !== id);
  setQueue(queue);
}

export function incrementRetries(id: string): number {
  const queue = getQueue();
  const item = queue.find((r) => r.id === id);
  if (!item) return -1;
  item.retries += 1;
  setQueue(queue);
  return item.retries;
}

export function isMaxRetriesReached(item: QueuedRequest): boolean {
  return item.retries >= MAX_RETRIES;
}

export function clearQueue(): void {
  queueStorage.delete(QUEUE_KEY);
}

export function getQueueSize(): number {
  return getQueue().length;
}
