import React, { useState } from 'react';
import { View, Text, Platform } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Fingerprint,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
  Zap,
} from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { devicesApi } from '@services/api/devicesApi';
import { deviceInfoService } from '@services/security/deviceInfo';
import { passkeyService } from '@services/security/passkeyService';
import { mapPasskeyError } from '@services/security/passkeyErrorMapper';
import { registerForPushNotifications } from '@services/security/pushService';
import { hardwareDPoP } from 'expo-hardware-dpop';
import type { User } from '@/types/auth.types';

type AuthStackParamList = {
  Login: undefined;
  DeviceBinding: {
    email: string;
    /** Legacy fingerprint flow */
    tempToken?: string;
    /** New WebAuthn passkey flow */
    registrationOptionsJson?: string;
  };
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'DeviceBinding'>;
type R = RouteProp<AuthStackParamList, 'DeviceBinding'>;

function defaultDeviceName(): string {
  return Platform.OS === 'ios' ? 'iPhone' : 'Android Device';
}

function computeExpiresAt(): number {
  return Date.now() + 15 * 60 * 1000;
}

export default function DeviceBindingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<R>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, spacing, withOpacity } = useTheme();
  const { setSession } = useAuthStore();

  const { email, tempToken, registrationOptionsJson } = route.params;
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      if (registrationOptionsJson) {
        const result = await passkeyService.registerWithOptions(email, registrationOptionsJson);
        if (result.success && result.token && result.user) {
          setCompleted(true);
          Toast.show({ type: 'success', text1: t('auth.deviceRegisteredSuccess') });
          await setSession(result.user as User, result.token, computeExpiresAt());
          // Push token kaydı — fire-and-forget; permission reddedilirse no-op
          void registerForPushNotifications().catch(() => {});
        } else {
          setError(result.message ?? t('auth.deviceBindingFailed'));
        }
      } else if (tempToken) {
        const fingerprint = await deviceInfoService.getFingerprint();

        let attestation: { format: 'android-x509' | 'ios-appattest'; payload: string; keyId?: string; challenge: string } | undefined;
        if (hardwareDPoP.isAvailable()) {
          try {
            const isHwBacked = await hardwareDPoP.isHardwareBacked();
            if (isHwBacked) {
              const challenge = await devicesApi.getAttestationChallenge(tempToken);
              const result = await hardwareDPoP.attestKey(challenge);
              attestation = {
                format: result.format,
                payload: result.payload,
                keyId: result.keyId,
                challenge,
              };
            }
          } catch (attestErr) {
            console.warn('[DeviceBinding] Hardware attestation failed (non-fatal), continuing without:', attestErr);
          }
        }

        const result = await devicesApi.bindDevice(tempToken, fingerprint, defaultDeviceName(), attestation);
        if (result.success && result.token && result.user) {
          setCompleted(true);
          Toast.show({ type: 'success', text1: t('auth.deviceRegisteredSuccess') });
          await setSession(result.user as User, result.token, computeExpiresAt());
          // Push token kaydı — fire-and-forget; permission reddedilirse no-op
          void registerForPushNotifications().catch(() => {});
        } else {
          setError(result.message ?? t('auth.deviceBindingFailed'));
        }
      } else {
        setError(t('auth.deviceBindingFailed'));
      }
    } catch (err) {
      const mapped = mapPasskeyError(err);
      const message = t(mapped.i18nKey, { defaultValue: mapped.fallbackMessage });
      setError(message);
      console.error('[DeviceBinding] error:', err, '→ mapped:', mapped.i18nKey);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: KeyRound, label: t('auth.featurePasswordless') },
    { icon: Zap, label: t('auth.featureFast') },
    { icon: ShieldCheck, label: t('auth.featureSecure') },
  ];

  return (
    <AuthScaffold
      title={completed ? t('auth.deviceBindingComplete') : t('auth.biometricDeviceRegistration')}
      subtitle={completed ? t('auth.biometricRegisteredDesc') : t('auth.biometricDeviceRegistrationDesc')}
      showBack
      topRight={<AuthQuickActions />}
    >
      {/* Hero icon — gold ring + glass inner circle */}
      <Animated.View
        entering={FadeIn.duration(400)}
        style={{ alignSelf: 'center', marginVertical: spacing.lg }}
      >
        <LinearGradient
          colors={
            completed
              ? [
                  withOpacity(colors.status.success.DEFAULT, 0.35),
                  withOpacity(colors.status.success.DEFAULT, 0.05),
                ]
              : [
                  withOpacity(colors.accent.gold, 0.45),
                  withOpacity(colors.accent.gold, 0.05),
                ]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 132,
            height: 132,
            borderRadius: 66,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 100,
              height: 100,
              borderRadius: 50,
              backgroundColor: completed
                ? colors.status.success.light
                : colors.glass.background,
              borderWidth: 1.5,
              borderColor: completed
                ? withOpacity(colors.status.success.DEFAULT, 0.4)
                : withOpacity(colors.accent.gold, 0.55),
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: completed
                ? colors.status.success.DEFAULT
                : colors.accent.gold,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.18,
              shadowRadius: 16,
              elevation: 8,
            }}
          >
            {completed ? (
              <ShieldCheck size={52} color={colors.status.success.DEFAULT} strokeWidth={1.8} />
            ) : (
              <Fingerprint size={52} color={colors.accent.gold} strokeWidth={1.6} />
            )}
          </View>
        </LinearGradient>
      </Animated.View>

      {!completed && (
        <>
          {/* Info card — elegant amber notice */}
          <Animated.View entering={FadeInDown.duration(280).delay(120)}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: spacing.md,
                padding: spacing.md,
                borderRadius: 16,
                backgroundColor: withOpacity(colors.status.warning.light, 0.55),
                borderWidth: 1,
                borderColor: withOpacity(colors.status.warning.DEFAULT, 0.25),
                marginBottom: spacing.md,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.status.warning.light,
                  borderWidth: 1,
                  borderColor: withOpacity(colors.status.warning.DEFAULT, 0.35),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AlertTriangle size={18} color={colors.status.warning.dark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    letterSpacing: 1.2,
                    color: colors.status.warning.dark,
                    marginBottom: 4,
                    textTransform: 'uppercase',
                  }}
                >
                  {t('deviceBindingPage.importantWarning')}
                </Text>
                <Text
                  style={{
                    fontSize: fs.small,
                    color: colors.status.warning.dark,
                    lineHeight: 18,
                  }}
                >
                  {t('auth.deviceOneAccountWarning')}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Feature highlights row */}
          <Animated.View entering={FadeInDown.duration(280).delay(220)}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
                marginBottom: spacing.lg,
              }}
            >
              {features.map(({ icon: Icon, label }, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 8, flex: 1 }}>
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: withOpacity(colors.accent.gold, 0.12),
                      borderWidth: 1,
                      borderColor: withOpacity(colors.accent.gold, 0.32),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={20} color={colors.accent.gold} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      color: colors.text.tertiary,
                      fontWeight: '500',
                      textAlign: 'center',
                    }}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {error && (
            <Animated.View entering={FadeIn.duration(200)}>
              <Text
                style={{
                  color: colors.status.error.DEFAULT,
                  fontSize: fs.small,
                  marginBottom: spacing.sm,
                  textAlign: 'center',
                }}
              >
                {error}
              </Text>
            </Animated.View>
          )}

          {/* Primary CTA */}
          <Animated.View entering={FadeInDown.duration(280).delay(320)}>
            <GlassButton
              title={loading ? t('auth.biometricWaiting') : t('auth.registerDevice')}
              onPress={handleRegister}
              loading={loading}
              disabled={loading}
              fullWidth
              size="lg"
              icon={<Fingerprint size={20} color="#FFFFFF" />}
            />
          </Animated.View>
        </>
      )}

      {/* Back / login button */}
      <Animated.View entering={FadeInDown.duration(280).delay(380)}>
        <GlassButton
          title={completed ? t('auth.goToLoginPage') : t('auth.backToLogin')}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Login' }] })}
          variant="outline"
          size="md"
          fullWidth
          style={{ marginTop: spacing.md }}
        />
      </Animated.View>
    </AuthScaffold>
  );
}
