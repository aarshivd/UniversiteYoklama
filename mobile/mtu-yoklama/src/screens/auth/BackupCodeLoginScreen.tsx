import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, KeyRound, ShieldCheck, AlertCircle, Clock, Smartphone } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { authApi } from '@services/api/authApi';
import { handleApiError } from '@utils/errorHandler';
import type { User } from '@/types/auth.types';

type BackupLoginMode = 'temp' | 'rebind';

type AuthStackParamList = {
  Login: undefined;
  DeviceBinding: {
    email: string;
    tempToken?: string;
    registrationOptionsJson?: string;
  };
  BackupCodeLogin: undefined;
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'BackupCodeLogin'>;

export default function BackupCodeLoginScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing, withOpacity } = useTheme();
  const { setSession } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [backupCode, setBackupCode] = useState('');
  // Default 'temp' (tek seferlik) — çoğu kullanıcı arkadaş cihazından geçici giriş için
  // backup code kullanır. Kalıcı re-bind nadir senaryo (cihaz değişti/kayıp).
  const [mode, setMode] = useState<BackupLoginMode>('temp');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [codeError, setCodeError] = useState<string | undefined>();
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    let ok = true;
    setEmailError(undefined);
    setPasswordError(undefined);
    setCodeError(undefined);

    if (!email.trim()) {
      setEmailError(t('auth.emailRequired'));
      ok = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(t('auth.emailInvalid'));
      ok = false;
    }
    if (!password) {
      setPasswordError(t('auth.passwordRequired'));
      ok = false;
    }
    const code = backupCode.trim();
    if (!code || code.length !== 8) {
      setCodeError(t('auth.backupCodeInvalid'));
      ok = false;
    }
    return ok;
  };

  const handleSubmit = async () => {
    if (submitting || !validate()) return;
    setApiError(null);
    setSubmitting(true);
    try {
      const res = await authApi.loginWithBackupCode({
        email: email.trim(),
        password,
        backupCode: backupCode.trim().toUpperCase(),
        mode,
      });

      if (!res.success) {
        setApiError(res.message ?? t('auth.backupCodeInvalid'));
        return;
      }

      Toast.show({ type: 'success', text1: t('auth.backupCodeLoginSuccess') });

      if (typeof res.remainingBackupCodes === 'number' && res.backupCodeLowWarning) {
        Toast.show({
          type: 'info',
          text1: t('auth.backupCodeLowWarning', { count: res.remainingBackupCodes }),
          visibilityTime: 6000,
        });
      }

      // Mode 'temp': Backend doğrudan token + user dönüyor → setSession + dashboard
      if (mode === 'temp' && res.token && res.user) {
        // 1 saatlik kısa-ömürlü session — kullanıcı dashboard'a düşer
        await setSession(res.user as User, res.token, Date.now() + 60 * 60 * 1000);
        return;
      }

      // Mode 'rebind': Backend hem `registrationOptionsJson` hem `requireDeviceChange`/
      // `deviceBindingRequired` flag'lerini set eder (Phase 1 T2.2 ve Phase 2 P2.M2).
      // Defansif kontrol: iki sinyalden biri yeterli — backend tarafı değişse bile
      // mobile UI rebind ekranına yönlenir.
      const shouldRebind =
        Boolean(res.registrationOptionsJson) ||
        res.requireDeviceChange === true ||
        res.deviceBindingRequired === true;

      if (shouldRebind && res.registrationOptionsJson) {
        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'DeviceBinding',
              params: {
                email: email.trim(),
                registrationOptionsJson: res.registrationOptionsJson,
              },
            },
          ],
        });
        return;
      }

      setApiError(t('auth.genericError'));
    } catch (err) {
      handleApiError(err);
      const msg = err instanceof Error ? err.message : t('auth.genericError');
      setApiError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScaffold
      title={t('auth.backupCodeLoginTitle')}
      subtitle={t('auth.backupCodeLoginDesc')}
      showBack
      topRight={<AuthQuickActions />}
    >
      <View style={{ alignItems: 'center', marginVertical: spacing.md }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: withOpacity(colors.accent.gold, 0.12),
            borderWidth: 1.5,
            borderColor: withOpacity(colors.accent.gold, 0.45),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ShieldCheck size={36} color={colors.accent.gold} strokeWidth={1.8} />
        </View>
      </View>

      {apiError && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: 12,
            backgroundColor: withOpacity(colors.status.error.DEFAULT, 0.08),
            borderWidth: 1,
            borderColor: withOpacity(colors.status.error.DEFAULT, 0.25),
            marginBottom: spacing.md,
          }}
        >
          <AlertCircle size={18} color={colors.status.error.DEFAULT} />
          <Text style={{ flex: 1, color: colors.status.error.DEFAULT, fontSize: fs.small }}>
            {apiError}
          </Text>
        </View>
      )}

      <GlassInput
        label={t('auth.email')}
        placeholder={t('auth.emailPlaceholder')}
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        leftIcon={<Mail size={20} color={colors.text.tertiary} />}
        returnKeyType="next"
      />

      <GlassInput
        label={t('auth.password')}
        placeholder={t('auth.passwordPlaceholder')}
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        secureTextEntry
        autoComplete="password"
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
        returnKeyType="next"
      />

      <GlassInput
        label={t('auth.backupCodeLabel')}
        placeholder={t('auth.backupCodePlaceholder')}
        value={backupCode}
        onChangeText={(v) => setBackupCode(v.toUpperCase())}
        error={codeError}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        leftIcon={<KeyRound size={20} color={colors.text.tertiary} />}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />

      {/* Mode seçimi — temp (default, arkadaş cihazı) vs rebind (yeni telefonum) */}
      <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginLeft: 4 }}>
          {t('auth.backupCodeModeLabel')}
        </Text>

        <ModeOption
          selected={mode === 'temp'}
          onPress={() => setMode('temp')}
          icon={<Clock size={18} color={mode === 'temp' ? colors.input.focusBorder : colors.text.tertiary} />}
          title={t('auth.backupCodeModeTemp')}
          subtitle={t('auth.backupCodeModeTempDesc')}
          colors={colors}
          fs={fs}
          fw={fw}
          spacing={spacing}
          withOpacity={withOpacity}
        />

        <ModeOption
          selected={mode === 'rebind'}
          onPress={() => setMode('rebind')}
          icon={<Smartphone size={18} color={mode === 'rebind' ? colors.input.focusBorder : colors.text.tertiary} />}
          title={t('auth.backupCodeModeRebind')}
          subtitle={t('auth.backupCodeModeRebindDesc')}
          colors={colors}
          fs={fs}
          fw={fw}
          spacing={spacing}
          withOpacity={withOpacity}
        />
      </View>

      <GlassButton
        title={submitting ? t('auth.loggingIn') : t('auth.loginButton')}
        onPress={handleSubmit}
        loading={submitting}
        disabled={submitting}
        fullWidth
        size="lg"
        style={{ marginTop: spacing.md }}
      />

      <GlassButton
        title={t('auth.backToLogin')}
        onPress={() => navigation.goBack()}
        variant="outline"
        size="md"
        fullWidth
        style={{ marginTop: spacing.md }}
      />
    </AuthScaffold>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Mode seçimi kartı — temp / rebind radio benzeri visual
// ─────────────────────────────────────────────────────────────────────
function ModeOption({
  selected,
  onPress,
  icon,
  title,
  subtitle,
  colors,
  fs,
  fw,
  spacing,
  withOpacity,
}: {
  selected: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  spacing: ReturnType<typeof useTheme>['spacing'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: 12,
        backgroundColor: selected
          ? withOpacity(colors.input.focusBorder, 0.08)
          : colors.glass.backgroundMedium,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.input.focusBorder : colors.input.border,
      }}
    >
      <View style={{ marginTop: 2 }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: selected ? colors.input.focusBorder : colors.text.primary,
            fontWeight: fw.semibold,
          }}
        >
          {title}
        </Text>
        <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 2, lineHeight: 16 }}>
          {subtitle}
        </Text>
      </View>
      {/* Radio dot */}
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          borderWidth: 1.5,
          borderColor: selected ? colors.input.focusBorder : colors.text.tertiary,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
        }}
      >
        {selected && (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: colors.input.focusBorder,
            }}
          />
        )}
      </View>
    </Pressable>
  );
}
