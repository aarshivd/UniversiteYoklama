import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { House, BookOpen, QrCode, Clock, User as UserIcon } from 'lucide-react-native';
import StudentHomeScreen from '@screens/student/StudentHomeScreen';
import MyCoursesScreen from '@screens/student/MyCoursesScreen';
import QRScannerScreen from '@screens/student/QRScannerScreen';
import AttendanceHistoryScreen from '@screens/student/AttendanceHistoryScreen';
import StudentProfileScreen from '@screens/student/StudentProfileScreen';
import MyExcusesScreen from '@screens/student/MyExcusesScreen';
import SubmitExcuseScreen from '@screens/student/SubmitExcuseScreen';
import MyReportsScreen from '@screens/student/MyReportsScreen';
import NotificationsScreen from '@screens/student/NotificationsScreen';
import SettingsScreen from '@screens/student/SettingsScreen';
import DeviceChangeRequestScreen from '@screens/auth/DeviceChangeRequestScreen';
import MyDevicesScreen from '@screens/student/MyDevicesScreen';
import BackupCodesScreen from '@screens/student/BackupCodesScreen';
import { useTheme } from '@theme/ThemeContext';
import { GlassTabBar } from '@components/glass/GlassTabBar';
import { usePushNotificationDeepLink } from '@hooks/usePushNotificationDeepLink';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function StudentTabs() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.input.focusBorder,
        tabBarInactiveTintColor: colors.text.tertiary,
      }}
    >
      <Tab.Screen
        name="Home"
        component={StudentHomeScreen}
        options={{ title: t('nav.student.home'), tabBarIcon: ({ color, size }) => <House size={size} color={color} /> }}
      />
      <Tab.Screen
        name="Courses"
        component={MyCoursesScreen}
        options={{ title: t('nav.student.courses'), tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} /> }}
      />
      <Tab.Screen
        name="Scanner"
        component={QRScannerScreen}
        options={{ title: t('nav.student.scanner'), tabBarIcon: ({ color, size }) => <QrCode size={size} color={color} /> }}
      />
      <Tab.Screen
        name="History"
        component={AttendanceHistoryScreen}
        options={{ title: t('nav.student.history'), tabBarIcon: ({ color, size }) => <Clock size={size} color={color} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={StudentProfileScreen}
        options={{ title: t('nav.student.profile'), tabBarIcon: ({ color, size }) => <UserIcon size={size} color={color} /> }}
      />
    </Tab.Navigator>
  );
}

export function StudentNavigator() {
  usePushNotificationDeepLink();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StudentTabs" component={StudentTabs} />
      <Stack.Screen name="MyExcuses" component={MyExcusesScreen} />
      <Stack.Screen name="SubmitExcuse" component={SubmitExcuseScreen} />
      <Stack.Screen name="MyReports" component={MyReportsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="MyDevices" component={MyDevicesScreen} />
      <Stack.Screen name="BackupCodes" component={BackupCodesScreen} />
      <Stack.Screen name="DeviceChangeRequest" component={DeviceChangeRequestScreen} />
    </Stack.Navigator>
  );
}
