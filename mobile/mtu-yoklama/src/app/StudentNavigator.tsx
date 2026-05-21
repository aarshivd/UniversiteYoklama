import React, { lazy, Suspense } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { House, BookOpen, QrCode, Clock, User as UserIcon } from 'lucide-react-native';
import StudentHomeScreen from '@screens/student/StudentHomeScreen';
import MyCoursesScreen from '@screens/student/MyCoursesScreen';
import QRScannerScreen from '@screens/student/QRScannerScreen';
import AttendanceHistoryScreen from '@screens/student/AttendanceHistoryScreen';
import StudentProfileScreen from '@screens/student/StudentProfileScreen';

const MyExcusesScreen = lazy(() => import('@screens/student/MyExcusesScreen'));
const SubmitExcuseScreen = lazy(() => import('@screens/student/SubmitExcuseScreen'));
const MyReportsScreen = lazy(() => import('@screens/student/MyReportsScreen'));
const NotificationsScreen = lazy(() => import('@screens/student/NotificationsScreen'));
const SettingsScreen = lazy(() => import('@screens/student/SettingsScreen'));
const DeviceChangeRequestScreen = lazy(() => import('@screens/auth/DeviceChangeRequestScreen'));
const MyDevicesScreen = lazy(() => import('@screens/student/MyDevicesScreen'));
const BackupCodesScreen = lazy(() => import('@screens/student/BackupCodesScreen'));
const ExamScheduleScreen = lazy(() => import('@screens/student/ExamScheduleScreen'));

function ScreenLoader() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}

function withSuspense<P extends object>(Component: React.ComponentType<P>) {
  return (props: P) => (
    <Suspense fallback={<ScreenLoader />}>
      <Component {...props} />
    </Suspense>
  );
}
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
      <Stack.Screen name="MyExcuses" component={withSuspense(MyExcusesScreen)} />
      <Stack.Screen name="SubmitExcuse" component={withSuspense(SubmitExcuseScreen)} />
      <Stack.Screen name="MyReports" component={withSuspense(MyReportsScreen)} />
      <Stack.Screen name="Notifications" component={withSuspense(NotificationsScreen)} />
      <Stack.Screen name="Settings" component={withSuspense(SettingsScreen)} />
      <Stack.Screen name="MyDevices" component={withSuspense(MyDevicesScreen)} />
      <Stack.Screen name="BackupCodes" component={withSuspense(BackupCodesScreen)} />
      <Stack.Screen name="DeviceChangeRequest" component={withSuspense(DeviceChangeRequestScreen)} />
      <Stack.Screen name="ExamSchedule" component={withSuspense(ExamScheduleScreen)} />
    </Stack.Navigator>
  );
}
