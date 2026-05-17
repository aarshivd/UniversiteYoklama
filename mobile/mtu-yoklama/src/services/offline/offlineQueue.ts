import { createMMKV } from 'react-native-mmkv';

const QUEUE_KEY = 'queue';
const MAX_QUEUE_SIZE = 50;
const MAX_RETRIES = 5;

let _queueStorage: ReturnType<typeof createMMKV> | null = null;
function queueStorage() {
  if (!_queueStorage) {
    _queueStorage = createMMKV({
      id: 'offline-queue',
      encryptionKey: process.env.EXPO_PUBLIC_MMKV_KEY || 'fallback-dev-only',
    });
  }
  return _queueStorage;
}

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
  const raw = queueStorage().getString(QUEUE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as QueuedRequest[];
  } catch {
    queueStorage().remove(QUEUE_KEY);
    return [];
  }
}

function setQueue(queue: QueuedRequest[]): void {
  queueStorage().set(QUEUE_KEY, JSON.stringify(queue));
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
  queueStorage().remove(QUEUE_KEY);
}

export function getQueueSize(): number {
  return getQueue().length;
}
