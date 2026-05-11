import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, Lock } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { Logo } from '@components/ui/Logo';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { authApi } from '@services/api/authApi';
import useWebAuthn from '@hooks/useWebAuthn';
import { passkeyService } from '@services/security/passkeyService';
import { handleApiError } from '@utils/errorHandler';
import type { User } from '@/types/auth.types';

type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email?: string } | undefined;
  DeviceBinding: {
    email: string;
    tempToken?: string;
    registrationOptionsJson?: string;
  };
  Register: undefined;
  ForceChangePassword: { email: string; tempToken?: string };
  DeviceChangeRequest: { email?: string } | undefined;
  BackupCodeLogin: undefined;
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

function computeExpiresAt(expiresIn?: number): number {
  const seconds = expiresIn && expiresIn > 0 ? expiresIn : 15 * 60;
  return Date.now() + seconds * 1000;
}

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();
  const { setSession } = useAuthStore();
  const { isLoading: webAuthnLoading } = useWebAuthn();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    let ok = true;
    setEmailError(undefined);
    setPasswordError(undefined);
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
    return ok;
  };

  const completeLogin = async (token: string, user: User) => {
    await setSession(user, token, computeExpiresAt());
  };

  const handleLogin = async () => {
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });

      // Phase 9: Risk skor BLOCK → kullanıcıya açık mesaj
      if (res.riskAction === 'block') {
        Toast.show({
          type: 'error',
          text1: t('auth.securityCheckFailedTitle'),
          text2: res.message ?? t('auth.securityCheckFailedBody'),
          visibilityTime: 8000,
        });
        return;
      }

      // Phase 9: WARN/STEP_UP → kullanıcıya bilgi (akış engellenmez ama görünür)
      if (res.riskAction === 'warn' || res.riskAction === 'stepUp') {
        Toast.show({
          type: 'info',
          text1: t('auth.securityWarningTitle'),
          text2: (res.riskReasons ?? []).slice(0, 2).join(', '),
          visibilityTime: 5000,
        });
      }

      // Cihaz başka bir kullanıcıya kayıtlı → giriş engellendi (BUG-3 guard)
      if (res.deviceConflict) {
        Toast.show({
          type: 'error',
          text1: t('auth.deviceConflictTitle'),
          text2: res.message ?? t('auth.deviceConflictBody'),
        });
        return;
      }

      // Hesabın zaten aktif cihazı var → DeviceChangeRequest akışı (BUG-4 guard)
      if (res.requireDeviceChange) {
        Toast.show({
          type: 'info',
          text1: t('auth.deviceChangeRequiredTitle'),
          text2: res.message ?? t('auth.deviceChangeRequiredBody'),
        });
        navigation.navigate('DeviceChangeRequest', { email: email.trim() });
        return;
      }

      if (!res.success) {
        Toast.show({ type: 'error', text1: t('auth.loginFailed'), text2: res.message });
        return;
      }

      if (res.forcePasswordChange) {
        if (res.token && res.user) {
          await setSession(res.user, res.token, computeExpiresAt());
        }
        navigation.navigate('ForceChangePassword', {
          email: email.trim(),
          tempToken: res.token,
        });
        return;
      }

      // Legacy fingerprint binding (backward compat — older accounts without WebAuthn)
      if (res.deviceBindingRequired && res.tempToken) {
        navigation.navigate('DeviceBinding', {
          email: email.trim(),
          tempToken: res.tempToken,
        });
        return;
      }

      // New device: backend returned WebAuthn registration options → first-time passkey setup
      if (res.webAuthnRequired && !res.webAuthnRegistered && res.registrationOptionsJson) {
        navigation.navigate('DeviceBinding', {
          email: email.trim(),
          registrationOptionsJson: res.registrationOptionsJson,
        });
        return;
      }

      // Existing passkey: backend returned assertion options → authenticate with passkey
      if (res.webAuthnRequired && res.webAuthnRegistered && res.assertionOptionsJson) {
        const assertion = await passkeyService.authenticateWithOptions(
          email.trim(),
          res.assertionOptionsJson,
        );
        if (assertion?.success && assertion.token && assertion.user) {
          await completeLogin(assertion.token, assertion.user as User);
          Toast.show({ type: 'success', text1: t('auth.loginSuccess') });
        } else {
          Toast.show({ type: 'error', text1: t('auth.loginFailed'), text2: assertion?.message });
        }
        return;
      }

      if (res.token && res.user) {
        await completeLogin(res.token, res.user);
        Toast.show({ type: 'success', text1: t('auth.loginSuccess') });
        return;
      }

      Toast.show({ type: 'error', text1: t('auth.loginError') });
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || webAuthnLoading;

  return (
    <AuthScaffold
      topRight={<AuthQuickActions />}
      topAccessory={
        <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
          <Logo size="lg" variant="mark-with-name" />
        </View>
      }
    >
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
        returnKeyType="done"
        onSubmitEditing={handleLogin}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
        <GlassButton
          title={t('auth.useBackupCode')}
          onPress={() => navigation.navigate('BackupCodeLogin')}
          variant="ghost"
          size="sm"
          textColor={colors.text.tertiary}
        />
        <GlassButton
          title={t('auth.forgotPassword')}
          onPress={() => navigation.navigate('ForgotPassword')}
          variant="ghost"
          size="sm"
          textColor={colors.input.focusBorder}
        />
      </View>

      <GlassButton
        title={isBusy ? t('auth.loggingIn') : t('auth.loginButton')}
        onPress={handleLogin}
        loading={isBusy}
        disabled={isBusy}
        fullWidth
        size="lg"
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.lg }}>
        <Text style={{ color: colors.text.tertiary, fontSize: fs.small }}>
          {t('auth.noAccount')}
        </Text>
        <GlassButton
          title={t('auth.register')}
          onPress={() => navigation.navigate('Register')}
          variant="ghost"
          size="sm"
          textColor={colors.input.focusBorder}
        />
      </View>

      <GlassButton
        title={t('auth.deviceChangeRequest')}
        onPress={() => navigation.navigate('DeviceChangeRequest')}
        variant="outline"
        size="md"
        fullWidth
        style={{ marginTop: spacing.sm }}
      />
    </AuthScaffold>
  );
}
