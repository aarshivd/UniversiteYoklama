import * as signalR from '@microsoft/signalr';
import { Config } from '@constants/config';
import { getAccessToken } from '@services/api/apiClient';

let connection: signalR.HubConnection | null = null;
let connectingPromise: Promise<signalR.HubConnection> | null = null;

function buildConnection(): signalR.HubConnection {
  const base = Config.API_BASE_URL.replace(/\/api\/?$/, '').replace(/\/$/, '');
  const hubUrl = `${base}/hubs/devices`;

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

export async function getDeviceHubConnection(): Promise<signalR.HubConnection> {
  if (connection?.state === signalR.HubConnectionState.Connected) {
    return connection;
  }

  if (connectingPromise) {
    return connectingPromise;
  }

  connectingPromise = (async () => {
    try {
      const conn = buildConnection();
      await conn.start();
      connection = conn;
      return conn;
    } catch (err) {
      throw err;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

export async function stopDeviceHubConnection(): Promise<void> {
  if (connection) {
    try {
      await connection.stop();
    } catch {
      /* ignore */
    }
    connection = null;
  }
}
