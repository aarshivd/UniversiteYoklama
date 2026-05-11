import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';

export function usePushNotificationDeepLink() {
  const navigation = useNavigation<any>();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, string>;
      if (!data?.type) return;

      switch (data.type) {
        case 'device_policy_update':
          navigation.navigate('MyDevices' as never);
          break;
        case 'device_change_request':
          navigation.navigate('DeviceChangeRequest' as never);
          break;
        case 'device_blocked':
          navigation.navigate('MyDevices' as never);
          break;
      }
    });
    return () => subscription.remove();
  }, [navigation]);
}
