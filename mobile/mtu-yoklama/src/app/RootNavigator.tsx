import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '@store/authStore';
import { useSessionStore } from '@store/sessionStore';
import { registerAuthHandlers } from '@services/api/apiClient';
import { initializeAppCheck } from '@services/security/appCheck';
import { initializeFreeRASP } from '@services/security/raspService';
import { useOfflineFlush } from '@hooks/useOfflineFlush';
import { GradientBackground } from '@components/layout/GradientBackground';
import { OfflineBanner } from '@components/glass/OfflineBanner';
import { useTheme } from '@theme/ThemeContext';
import { AuthNavigator } from './AuthNavigator';
import { StudentNavigator } from './StudentNavigator';
import { TeacherNavigator } from './TeacherNavigator';
import SecurityBlockedScreen from '@screens/SecurityBlockedScreen';

export function RootNavigator() {
  const { isAuthenticated, user, isHydrating, hydrate, logout } = useAuthStore();
  const { colors } = useTheme();
  const { blocked } = useSessionStore();

  // T+4.16: Network restore → offline queue auto-flush
  useOfflineFlush();

  useEffect(() => {
    initializeAppCheck();
    void initializeFreeRASP(
      'edu.mtu.yoklama',
      'edu.mtu.yoklama',
      process.env.EXPO_PUBLIC_IOS_TEAM_ID ?? '',
    );
    registerAuthHandlers({
      onUnauthorized: () => {
        void logout();
      },
      getBearerToken: () => useAuthStore.getState().accessToken,
    });
    void hydrate();
  }, [hydrate, logout]);

  if (isHydrating) {
    return (
      <GradientBackground>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={colors.text.primary} />
        </View>
      </GradientBackground>
    );
  }

  if (blocked) {
    return <SecurityBlockedScreen />;
  }

  return (
    <NavigationContainer>
      <View style={{ flex: 1 }}>
        <OfflineBanner />
        {!isAuthenticated ? (
          <AuthNavigator />
        ) : user?.userType === 'Teacher' ? (
          <TeacherNavigator />
        ) : (
          <StudentNavigator />
        )}
      </View>
    </NavigationContainer>
  );
}
