import { initializeApp, type FirebaseApp, getApps } from 'firebase/app';
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
  type Messaging,
  type MessagePayload,
} from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const VAPID_KEY = import.meta.env.VITE_FCM_VAPID_KEY;

function isConfigComplete(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId &&
      VAPID_KEY,
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedMessaging: Messaging | null = null;
let messagingProbe: Promise<boolean> | null = null;

function getOrInitApp(): FirebaseApp | null {
  if (!isConfigComplete()) return null;
  if (cachedApp) return cachedApp;

  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0]! : initializeApp(firebaseConfig);
  return cachedApp;
}

async function probeSupport(): Promise<boolean> {
  if (messagingProbe) return messagingProbe;
  messagingProbe = isSupported().catch(() => false);
  return messagingProbe;
}

export async function getMessagingInstance(): Promise<Messaging | null> {
  if (cachedMessaging) return cachedMessaging;
  if (!isConfigComplete()) return null;

  const supported = await probeSupport();
  if (!supported) return null;

  const app = getOrInitApp();
  if (!app) return null;

  cachedMessaging = getMessaging(app);
  return cachedMessaging;
}

function buildSwUrl(): string {
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey ?? '',
    authDomain: firebaseConfig.authDomain ?? '',
    projectId: firebaseConfig.projectId ?? '',
    messagingSenderId: firebaseConfig.messagingSenderId ?? '',
    appId: firebaseConfig.appId ?? '',
  });
  return `/firebase-messaging-sw.js?${params.toString()}`;
}

export async function getPushToken(): Promise<string | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  const messaging = await getMessagingInstance();
  if (!messaging) return null;

  try {
    const registration = await navigator.serviceWorker.register(buildSwUrl(), {
      scope: '/firebase-cloud-messaging-push-scope',
    });

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    return token || null;
  } catch (err) {
    console.error('[Push] getPushToken failed:', err);
    return null;
  }
}

export async function unregisterPushServiceWorker(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const reg of registrations) {
      if (reg.active?.scriptURL.includes('firebase-messaging-sw.js')) {
        await reg.unregister();
      }
    }
  } catch {

  }
}

export async function onForegroundMessage(
  handler: (payload: MessagePayload) => void,
): Promise<() => void> {
  const messaging = await getMessagingInstance();
  if (!messaging) return () => {};
  return onMessage(messaging, handler);
}

export function isPushAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (!('Notification' in window)) return false;
  if (!('serviceWorker' in navigator)) return false;
  return isConfigComplete();
}

export function getCurrentPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

