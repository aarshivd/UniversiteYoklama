import * as signalR from '@microsoft/signalr';
import { Config } from '@constants/config';
import { getAccessToken } from '@services/api/apiClient';

/**
 * SignalR client — backend AttendanceHub bağlantısı
 *
 * Bağlantı /hubs/attendance üzerinden sağlanır. Web ile aynı pattern:
 *   - JoinSession / LeaveSession ile session-{id} grubuna katıl
 *   - QrCodeRefreshed event'i: başka bir cihazdan QR yenilendi → local state güncelle
 *   - AutoRefreshToggled event'i: auto-refresh toggle değişti
 *
 * Lifecycle:
 *   - Bağlantı tekildir (singleton) — birden fazla screen'in tetiklemesi sorun çıkarmaz
 *   - withAutomaticReconnect ile arka plana atılınca/disconnect olunca kendi başına yeniden bağlanır
 *   - getAccessToken her bağlantı kurulduğunda yenilenir (token rotation desteklenir)
 */

let connection: signalR.HubConnection | null = null;
let connectingPromise: Promise<signalR.HubConnection> | null = null;

function buildConnection(): signalR.HubConnection {
  // API_BASE_URL örn: "https://example.com/api" — hub /hubs/attendance'a gider
  // baseURL'in sonunda /api varsa onu kaldır, yoksa olduğu gibi kullan
  const base = Config.API_BASE_URL.replace(/\/api\/?$/, '').replace(/\/$/, '');
  const hubUrl = `${base}/hubs/attendance`;

  return new signalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      accessTokenFactory: () => getAccessToken() ?? '',
      transport:
        signalR.HttpTransportType.WebSockets |
        signalR.HttpTransportType.LongPolling,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}

export async function getAttendanceHubConnection(): Promise<signalR.HubConnection> {
  if (connection?.state === signalR.HubConnectionState.Connected) {
    return connection;
  }

  // Eşzamanlı bağlantı denemelerini kuyruklayalım
  if (connectingPromise) {
    return connectingPromise;
  }

  connectingPromise = (async () => {
    try {
      if (!connection || connection.state === signalR.HubConnectionState.Disconnected) {
        connection = buildConnection();
      }
      if (connection.state === signalR.HubConnectionState.Disconnected) {
        await connection.start();
      }
      return connection;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

/**
 * Bir session grubuna katıl — o oturuma ait QR/attendance event'lerini almaya başlar.
 */
export async function joinAttendanceSession(sessionId: number): Promise<void> {
  const conn = await getAttendanceHubConnection();
  try {
    await conn.invoke('JoinSession', sessionId.toString());
  } catch (err) {
    if (__DEV__) console.warn('[SignalR] JoinSession failed:', err);
  }
}

/**
 * Session grubundan ayrıl — fire-and-forget, bağlantı kapalıysa sessizce skip.
 */
export async function leaveAttendanceSession(sessionId: number): Promise<void> {
  if (!connection || connection.state !== signalR.HubConnectionState.Connected) return;
  try {
    await connection.invoke('LeaveSession', sessionId.toString());
  } catch {
    // Disconnect sırasında atılırsa görmezden gel
  }
}

export interface QrCodeRefreshedPayload {
  sessionId: number;
  newQrCodeData: string;
  newSessionCode: string;
  expiresAt: string;
  refreshedAt: string;
}

export interface AutoRefreshToggledPayload {
  sessionId: number;
  enabled: boolean;
  toggledAt: string;
}

export interface AttendanceRecordedPayload {
  sessionId: number;
  studentId?: number;
  [key: string]: unknown;
}

/**
 * Event listener kayıt. Geri dönen fonksiyon unsubscribe için kullanılır.
 * Bağlantı yoksa otomatik kuyruklanır — kurulunca handler eklenir.
 */
export function onQrCodeRefreshed(handler: (p: QrCodeRefreshedPayload) => void): () => void {
  let attached = false;
  let cancelled = false;
  (async () => {
    try {
      const conn = await getAttendanceHubConnection();
      if (cancelled) return;
      conn.on('QrCodeRefreshed', handler);
      attached = true;
    } catch {
      // sessizce skip — polling fallback devrede
    }
  })();
  return () => {
    cancelled = true;
    if (attached && connection) {
      connection.off('QrCodeRefreshed', handler);
    }
  };
}

export function onAutoRefreshToggled(handler: (p: AutoRefreshToggledPayload) => void): () => void {
  let attached = false;
  let cancelled = false;
  (async () => {
    try {
      const conn = await getAttendanceHubConnection();
      if (cancelled) return;
      conn.on('AutoRefreshToggled', handler);
      attached = true;
    } catch {
      // skip
    }
  })();
  return () => {
    cancelled = true;
    if (attached && connection) {
      connection.off('AutoRefreshToggled', handler);
    }
  };
}

export function onAttendanceRecorded(handler: (p: AttendanceRecordedPayload) => void): () => void {
  let attached = false;
  let cancelled = false;
  (async () => {
    try {
      const conn = await getAttendanceHubConnection();
      if (cancelled) return;
      conn.on('AttendanceRecorded', handler);
      attached = true;
    } catch {
      // skip
    }
  })();
  return () => {
    cancelled = true;
    if (attached && connection) {
      connection.off('AttendanceRecorded', handler);
    }
  };
}

/**
 * Kullanıcı logout olduğunda veya app shutdown'da çağırılabilir.
 */
export async function disconnectAttendanceHub(): Promise<void> {
  if (!connection) return;
  try {
    await connection.stop();
  } catch {
    // ignore
  }
  connection = null;
}
