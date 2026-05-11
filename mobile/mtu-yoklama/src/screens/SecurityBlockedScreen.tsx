import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react-native';
import { GlassButton } from '@components/glass/GlassButton';
import { GradientBackground } from '@components/layout/GradientBackground';
import { useTheme } from '@theme/ThemeContext';
import { useSessionStore } from '@store/sessionStore';
import { useAuthStore } from '@store/authStore';
import { universityColors } from '@theme/colors';

const REASON_KEY: Record<string, string> = {
  'root/jailbreak': 'security.reasons.rootJailbreak',
  'debugger': 'security.reasons.debugger',
  'emulator': 'security.reasons.emulator',
  'signature_mismatch': 'security.reasons.signatureMismatch',
  'hook_detected': 'security.reasons.hookDetected',
  'device_change': 'security.reasons.deviceChange',
};

export default function SecurityBlockedScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { blockReason, setBlocked } = useSessionStore();
  const { logout } = useAuthStore();

  const label = blockReason
    ? t(REASON_KEY[blockReason] ?? 'security.reasons.unknown', { reason: blockReason })
    : t('security.reasons.default');

  const handleLogout = () => {
    setBlocked(false);
    void logout();
  };

  return (
    <GradientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconWrapper}>
            <ShieldAlert size={72} color={colors.status.error.DEFAULT} />
          </View>

          <Text style={[styles.title, { color: colors.text.primary }]}>
            {t('security.accessBlocked')}
          </Text>

          <Text style={[styles.subtitle, { color: colors.text.secondary }]}>
            {label}
          </Text>

          <View style={[styles.infoBox, { backgroundColor: colors.glass.background, borderColor: colors.glass.border }]}>
            <Text style={[styles.infoText, { color: colors.text.tertiary }]}>
              {t('security.policyViolation')}
            </Text>
          </View>

          <View style={styles.logoRow}>
            <Text style={[styles.universityName, { color: universityColors.navy }]}>
              {t('security.universityName')}
            </Text>
            <Text style={[styles.appName, { color: colors.text.tertiary }]}>
              {t('security.appName')}
            </Text>
          </View>

          <GlassButton
            title={t('auth.logout')}
            onPress={handleLogout}
            variant="danger"
            fullWidth
            style={styles.button}
          />
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 20,
  },
  iconWrapper: {
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  infoBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginVertical: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  logoRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  universityName: {
    fontSize: 15,
    fontWeight: '600',
  },
  appName: {
    fontSize: 13,
  },
  button: {
    marginTop: 8,
    width: '100%',
  },
});
