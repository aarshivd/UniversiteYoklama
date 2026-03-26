import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import StudentHomeScreen from '@screens/student/StudentHomeScreen';
import QRScannerScreen from '@screens/student/QRScannerScreen';
import AttendanceHistoryScreen from '@screens/student/AttendanceHistoryScreen';
import StudentProfileScreen from '@screens/student/StudentProfileScreen';

const Tab = createBottomTabNavigator();

export function StudentNavigator() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={StudentHomeScreen} options={{ title: 'Ana Sayfa' }} />
      <Tab.Screen name="Scanner" component={QRScannerScreen} options={{ title: 'QR Tara' }} />
      <Tab.Screen name="History" component={AttendanceHistoryScreen} options={{ title: 'Derslerim' }} />
      <Tab.Screen name="Profile" component={StudentProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}
