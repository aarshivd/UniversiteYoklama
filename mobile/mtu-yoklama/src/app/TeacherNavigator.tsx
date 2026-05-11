import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, CalendarDays, QrCode, BarChart3, User as UserIcon } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeContext';
import { GlassTabBar } from '@components/glass/GlassTabBar';
import TeacherHomeScreen from '@screens/teacher/TeacherHomeScreen';
import TeacherCoursesScreen from '@screens/teacher/TeacherCoursesScreen';
import StartAttendanceScreen from '@screens/teacher/StartAttendanceScreen';
import TeacherReportsScreen from '@screens/teacher/TeacherReportsScreen';
import TeacherProfileScreen from '@screens/teacher/TeacherProfileScreen';
import LiveSessionScreen from '@screens/teacher/LiveSessionScreen';
import FullscreenQRModal from '@screens/teacher/FullscreenQRModal';
import SessionHistoryScreen from '@screens/teacher/SessionHistoryScreen';
import SessionDetailScreen from '@screens/teacher/SessionDetailScreen';
import CourseDetailScreen from '@screens/teacher/CourseDetailScreen';
import CourseStudentsScreen from '@screens/teacher/CourseStudentsScreen';
import CourseSessionsReportScreen from '@screens/teacher/CourseSessionsReportScreen';
import SessionAttendanceReportScreen from '@screens/teacher/SessionAttendanceReportScreen';
import NotificationsScreen from '@screens/student/NotificationsScreen';
import SettingsScreen from '@screens/student/SettingsScreen';
import DeviceChangeRequestScreen from '@screens/auth/DeviceChangeRequestScreen';
import MyDevicesScreen from '@screens/student/MyDevicesScreen';
import { usePushNotificationDeepLink } from '@hooks/usePushNotificationDeepLink';

export type TeacherTabParamList = {
  TeacherHome: undefined;
  TeacherCourses: undefined;
  StartAttendance: undefined;
  TeacherReports: undefined;
  TeacherProfile: undefined;
};

export type TeacherStackParamList = {
  TeacherTabs: undefined;
  LiveSession: { sessionId: number };
  FullscreenQR: { sessionId: number; sessionCode: string; qrCodeData: string; endTime: string };
  SessionHistory: undefined;
  SessionDetail: { sessionId: number };
  CourseDetail: { courseId: number };
  CourseStudents: { courseId: number; courseName: string };
  CourseSessionsReport: { courseId: number; courseName: string; courseCode: string };
  SessionAttendanceReport: { sessionId: number };
  Notifications: undefined;
  Settings: undefined;
  DeviceChangeRequest: undefined;
  MyDevices: undefined;
};

const Tab = createBottomTabNavigator<TeacherTabParamList>();
const Stack = createNativeStackNavigator<TeacherStackParamList>();

function TeacherTabs() {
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
        name="TeacherHome"
        component={TeacherHomeScreen}
        options={{
          title: t('nav.teacher.home'),
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="TeacherCourses"
        component={TeacherCoursesScreen}
        options={{
          title: t('nav.teacher.courses'),
          tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="StartAttendance"
        component={StartAttendanceScreen}
        options={{
          title: t('nav.teacher.attendance'),
          tabBarIcon: ({ color, size }) => <QrCode size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="TeacherReports"
        component={TeacherReportsScreen}
        options={{
          title: t('nav.teacher.reports'),
          tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="TeacherProfile"
        component={TeacherProfileScreen}
        options={{
          title: t('nav.teacher.profile'),
          tabBarIcon: ({ color, size }) => <UserIcon size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function TeacherNavigator() {
  usePushNotificationDeepLink();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TeacherTabs" component={TeacherTabs} />
      <Stack.Screen
        name="LiveSession"
        component={LiveSessionScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="FullscreenQR"
        component={FullscreenQRModal}
        options={{ orientation: 'portrait', gestureEnabled: false }}
      />
      <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} />
      <Stack.Screen name="SessionDetail" component={SessionDetailScreen} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
      <Stack.Screen name="CourseStudents" component={CourseStudentsScreen} />
      <Stack.Screen name="CourseSessionsReport" component={CourseSessionsReportScreen} />
      <Stack.Screen name="SessionAttendanceReport" component={SessionAttendanceReportScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="DeviceChangeRequest" component={DeviceChangeRequestScreen} />
      <Stack.Screen name="MyDevices" component={MyDevicesScreen} />
    </Stack.Navigator>
  );
}
