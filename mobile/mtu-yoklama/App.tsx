import './global.css';
import './src/i18n';
import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import Toast from 'react-native-toast-message';
import * as Sentry from '@sentry/react-native';

SplashScreen.preventAutoHideAsync().catch(() => {});

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const isRealSentryDsn = Boolean(sentryDsn) && sentryDsn!.startsWith('https://') && !sentryDsn!.includes('__SET');
if (!__DEV__ && isRealSentryDsn) {
  Sentry.init({
    dsn: sentryDsn!,
    environment: process.env.EXPO_PUBLIC_ENVIRONMENT ?? 'production',
    tracesSampleRate: 0.1,
    enableNativeCrashHandling: true,
    enableAutoSessionTracking: true,
    beforeSend(event) {
      if (event.request?.headers) {
        delete event.request.headers['Authorization'];
        delete event.request.headers['DPoP'];
        delete event.request.headers['X-Firebase-AppCheck'];
      }
      return event;
    },
  });
}
import { queryClient } from '@config/queryClient';
import { toastConfig } from '@config/toast.config';
import { ThemeProvider } from '@theme/ThemeContext';
import { RootNavigator } from './src/app/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { useSessionStore } from './src/store/sessionStore';
import { useSettingsStore } from './src/store/settingsStore';
import { useFeatureFlagsStore } from './src/store/featureFlagsStore';
import { getCurrentTimezone, getPublicFlags } from './src/services/api/systemSettingsApi';
import { initializeFreeRASP } from './src/services/security/raspService';
import { registerForPushNotifications } from './src/services/security/pushService';
import { registerBackgroundFlush } from './src/services/offline/backgroundFlush';

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

function SessionTimeoutWatcher() {
  const { isAuthenticated, logout } = useAuthStore();
  const { lastActivity, touch } = useSessionStore();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') touch();
    });
    return () => sub.remove();
  }, [touch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    timerRef.current = setInterval(() => {
      if (Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS) {
        void logout();
      }
    }, 60_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isAuthenticated, lastActivity, logout]);

  return null;
}

function PushRegister() {
  const { isAuthenticated, isHydrating } = useAuthStore();
  useEffect(() => {
    if (isAuthenticated && !isHydrating) {
      void registerForPushNotifications();
    }
  }, [isAuthenticated, isHydrating]);
  return null;
}

function BackgroundFlushInit() {
  useEffect(() => {
    void registerBackgroundFlush();
  }, []);
  return null;
}

function TimezoneInit() {
  useEffect(() => {
    getCurrentTimezone()
      .then(({ ianaId, offsetString, offsetHours }) =>
        useSettingsStore.getState().setTimezone(ianaId, offsetString, offsetHours)
      )
      .catch(() => { /* fallback: Europe/Istanbul kalır */ });
  }, []);
  return null;
}

function FeatureFlagsInit() {
  useEffect(() => {
    getPublicFlags()
      .then((flags) => {
        useFeatureFlagsStore.getState().setFlags({
          blockAttendance: flags['feature.blockAttendance.enabled'] === true,
        });
        useFeatureFlagsStore.getState().setInitialized(true);
      })
      .catch(() => {
        useFeatureFlagsStore.getState().setInitialized(true);
      });
  }, []);
  return null;
}

function FreeRASPInit() {
  useEffect(() => {
    void initializeFreeRASP(
      'edu.mtu.yoklama',
      'edu.mtu.yoklama',
      process.env.EXPO_PUBLIC_IOS_TEAM_ID ?? '',
    );
  }, []);
  return null;
}

export default function App() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <StatusBar style="auto" />
            <TimezoneInit />
            <FeatureFlagsInit />
            <FreeRASPInit />
            <PushRegister />
            <BackgroundFlushInit />
            <SessionTimeoutWatcher />
            <RootNavigator />
            <Toast config={toastConfig} />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
