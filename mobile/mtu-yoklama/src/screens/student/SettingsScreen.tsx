import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Languages, Moon, Sun, Shield, Smartphone, ChevronRight, Lock } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { FormScaffold } from '@components/scaffolds/FormScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { hardwareDPoP } from 'expo-hardware-dpop';
import { appStorage } from '@store/persistStorage';

const BIOMETRIC_GATING_KEY = 'security.biometric-dpop-enabled';

const LANGUAGES = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing, theme, toggleTheme } = useTheme();
  const { user } = useAuthStore();
  const isStudent = user?.userType === 'Student';

  // C3 — Biyometrik DPoP koruması (Phase 3)
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);

  useEffect(() => {
    if (!hardwareDPoP.isAvailable()) return;
    void (async () => {
      try {
        const available = await hardwareDPoP.isBiometryAvailable();
        setBiometricAvailable(available);
        const stored = appStorage.getBoolean(BIOMETRIC_GATING_KEY);
        setBiometricEnabled(stored ?? false);
      } catch {
        // ignore
      }
    })();
  }, []);

  const handleToggleBiometric = async (next: boolean) => {
    if (biometricBusy) return;
    setBiometricBusy(true);
    try {
      // DPoP key'i biyometrik gating ile yeniden üret.
      // invalidateOnEnrollment: true → yeni biyometri kayıt olunca key invalidate olur (theft koruması)
      await hardwareDPoP.regenerateWithBiometric(next);
      appStorage.set(BIOMETRIC_GATING_KEY, next);
      setBiometricEnabled(next);
      Toast.show({
        type: 'success',
        text1: next ? t('settings.biometricEnabled') : t('settings.biometricDisabled'),
      });
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: t('settings.biometricToggleFailed'),
        text2: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleChangeLanguage = async (code: string) => {
    await i18n.changeLanguage(code);
  };

  return (
    <FormScaffold title={t('nav.settings')} showBack={false}>
      <View>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs, marginLeft: 4 }}>
          {t('settings.language')}
        </Text>
        <GlassCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm }}>
            <Languages size={18} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.primary, fontWeight: fw.medium }}>{t('settings.language')}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {LANGUAGES.map(({ code, label }) => (
              <Pressable
                key={code}
                onPress={() => void handleChangeLanguage(code)}
                style={{
                  paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
                  backgroundColor: i18n.language === code ? colors.input.focusBorder : colors.glass.backgroundMedium,
                  borderWidth: 1,
                  borderColor: i18n.language === code ? colors.input.focusBorder : colors.input.border,
                }}
              >
                <Text style={{ color: i18n.language === code ? '#FFFFFF' : colors.text.secondary, fontSize: fs.small, fontWeight: fw.medium }}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </GlassCard>
      </View>

      <View>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs, marginLeft: 4 }}>
          {t('settings.theme')}
        </Text>
        <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {theme === 'dark' ? <Moon size={18} color={colors.text.tertiary} /> : <Sun size={18} color={colors.text.tertiary} />}
          <Text style={{ flex: 1, color: colors.text.primary, fontWeight: fw.medium }}>
            {theme === 'dark' ? t('settings.darkMode') : t('settings.lightMode')}
          </Text>
          <Switch
            value={theme === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.input.border, true: colors.input.focusBorder }}
          />
        </GlassCard>
      </View>

      {isStudent && biometricAvailable && (
        <View>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs, marginLeft: 4 }}>
            {t('settings.security')}
          </Text>
          <GlassCard>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Lock size={18} color={colors.text.tertiary} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: fw.medium }}>
                  {t('settings.biometricDpop')}
                </Text>
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 2 }}>
                  {t('settings.biometricDpopDesc')}
                </Text>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={(v) => void handleToggleBiometric(v)}
                disabled={biometricBusy}
                trackColor={{ false: colors.input.border, true: colors.input.focusBorder }}
              />
            </View>
          </GlassCard>
        </View>
      )}

      {/* Güvenlik bölümü — tüm cihaz/passkey/yedek kod yönetimi MyDevices ekranında
          birleşik olarak yer alır. SettingsScreen sadece linkler sunar (duplicate UX kaldırıldı).
          Çıkış butonu ProfileScreen'de kalır (single source). */}
      {isStudent && (
        <>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs, marginLeft: 4 }}>
            {t('settings.security')}
          </Text>

          <GlassCard>
            <Pressable
              onPress={() => (navigation as any).navigate('MyDevices')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Smartphone size={18} color={colors.text.tertiary} />
              <Text style={{ flex: 1, color: colors.text.primary, fontWeight: fw.medium }}>
                {t('settings.myDevices')}
              </Text>
              <ChevronRight size={16} color={colors.text.tertiary} />
            </Pressable>
          </GlassCard>

          <GlassCard>
            <Pressable
              onPress={() => (navigation as any).navigate('BackupCodes')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Lock size={18} color={colors.text.tertiary} />
              <Text style={{ flex: 1, color: colors.text.primary, fontWeight: fw.medium }}>
                {t('settings.backupCodesTitle')}
              </Text>
              <ChevronRight size={16} color={colors.text.tertiary} />
            </Pressable>
          </GlassCard>

          <GlassCard>
            <Pressable
              onPress={() => (navigation as any).navigate('DeviceChangeRequest')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <Shield size={18} color={colors.input.focusBorder} />
              <Text style={{ flex: 1, color: colors.input.focusBorder, fontWeight: fw.medium }}>
                {t('auth.deviceChangeRequest')}
              </Text>
              <ChevronRight size={16} color={colors.input.focusBorder} />
            </Pressable>
          </GlassCard>
        </>
      )}
    </FormScaffold>
  );
}
