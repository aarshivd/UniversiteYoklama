import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';

export function usePushNotificationDeepLink() {
  const navigation = useNavigation<any>();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, string>;
      const route = data?.screen ?? data?.type;
      if (!route) return;

      switch (route) {
        case 'device_policy_update':
          navigation.navigate('MyDevices' as never);
          break;
        case 'device_change_request':
          navigation.navigate('DeviceChangeRequest' as never);
          break;
        case 'device_blocked':
          navigation.navigate('MyDevices' as never);
          break;
        case 'ExamSchedule':
          navigation.navigate('ExamSchedule' as never);
          break;
        case 'Notifications':
          navigation.navigate('Notifications' as never);
          break;
        case 'MyExcuses':
          navigation.navigate('MyExcuses' as never);
          break;
        case 'Excuses':
          navigation.navigate('Excuses' as never);
          break;
        case 'MyCourses':
          navigation.navigate('Courses' as never);
          break;
        case 'Schedule':
          navigation.navigate('Schedule' as never);
          break;
        default:
          break;
      }
    });
    return () => subscription.remove();
  }, [navigation]);
}
