import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TeacherHomeScreen from '@screens/teacher/TeacherHomeScreen';
import LiveSessionScreen from '@screens/teacher/LiveSessionScreen';
import SessionHistoryScreen from '@screens/teacher/SessionHistoryScreen';
import TeacherProfileScreen from '@screens/teacher/TeacherProfileScreen';

const Tab = createBottomTabNavigator();

export function TeacherNavigator() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={TeacherHomeScreen} options={{ title: 'Ana Sayfa' }} />
      <Tab.Screen name="Session" component={LiveSessionScreen} options={{ title: 'Oturum' }} />
      <Tab.Screen name="History" component={SessionHistoryScreen} options={{ title: 'Geçmiş' }} />
      <Tab.Screen name="Profile" component={TeacherProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}
