/**
 * pushService — FCM/APNs push notification kayıt servisi.
 *
 * Akış:
 * 1. App authenticated → registerForPushNotifications() çağrılır
 * 2. Permission iste (kullanıcı reddederse no-op)
 * 3. Native push token al (FCM Android, APNs iOS)
 * 4. Backend'e POST /pushdevices/register
 * 5. Logout'ta unregisterPushToken() çağrılır
 *
 * Pattern: e-Devlet "Bu sen miydin?" cross-device prompt için backend bu token'lara push gönderir.
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import i18n from '@/i18n';
import { devicesApi } from '@services/api/devicesApi';

// Foreground'da bildirim göster (default = sessiz)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let registeredToken: string | null = null;

/**
 * Permission iste, native push token al, backend'e kaydet.
 * Her uygulama açılışında authenticated user için çağrılabilir (idempotent).
 */
export async function registerForPushNotifications(): Promise<string | null> {
  try {
    // Simulator/emulator: push token alınamaz
    if (!Device.isDevice) {
      console.warn('[Push] Push notifications fiziksel cihaz gerektirir (simulator/emulator desteklemiyor).');
      return null;
    }

    // Permission flow
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('[Push] Notification permission reddedildi');
      return null;
    }

    // Android: notification channel zorunlu (API 26+)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Genel',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0d9488',
      });
    }

    // Native device token (FCM/APNs) — backend Firebase Admin SDK ile bu token'a push gönderir
    const tokenData = await Notifications.getDevicePushTokenAsync();
    const token = tokenData.data as string;

    // Backend'e kaydet (idempotent — aynı token tekrar gelirse upsert yapılır)
    await devicesApi.registerPushToken({
      token,
      provider: tokenData.type === 'ios' ? 'apns' : 'fcm',
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      deviceName: Device.modelName ?? undefined,
      locale: i18n.language,
    });

    registeredToken = token;
    console.log('[Push] Token registered:', token.substring(0, 16) + '...');
    return token;
  } catch (err) {
    console.error('[Push] Register hatası:', err);
    return null;
  }
}

/**
 * Logout sırasında çağrılır — token backend'de pasifleştirilir.
 * Best-effort: hata olsa bile logout akışını engellemez.
 */
export async function unregisterPushNotifications(): Promise<void> {
  if (!registeredToken) return;
  try {
    await devicesApi.unregisterPushToken(registeredToken);
    console.log('[Push] Token unregistered');
  } catch (err) {
    console.error('[Push] Unregister hatası:', err);
  } finally {
    registeredToken = null;
  }
}
