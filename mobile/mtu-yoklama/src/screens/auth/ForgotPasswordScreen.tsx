import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, KeyRound } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { authApi } from '@services/api/authApi';
import { handleApiError } from '@utils/errorHandler';

type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email: string; verificationCode: string };
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

const RESEND_COOLDOWN = 60;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, spacing } = useTheme();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (step !== 2 || countdown <= 0) return;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [step, countdown]);

  const validateEmail = (): boolean => {
    setEmailError(undefined);
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError(t('auth.emailRequired'));
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError(t('auth.emailInvalid'));
      return false;
    }
    return true;
  };

  const handleSendCode = async () => {
    if (!validateEmail() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.sendPasswordResetCode({ email: email.trim() });
      if (res.success) {
        setStep(2);
        setCountdown(RESEND_COOLDOWN);
        Toast.show({ type: 'success', text1: t('auth.codeSent') });
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.codeSendFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.sendPasswordResetCode({ email: email.trim() });
      if (res.success) {
        setCountdown(RESEND_COOLDOWN);
        Toast.show({ type: 'success', text1: t('auth.resendCodeSent') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async () => {
    setCodeError(undefined);
    if (code.length !== 6) {
      setCodeError(t('auth.codeHint'));
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.verifyResetCode(email.trim(), code);
      if (res.success) {
        navigation.navigate('ResetPassword', { email: email.trim(), verificationCode: code });
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.codeVerifyFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScaffold
      title={step === 1 ? t('auth.forgotPasswordTitle') : t('auth.verifyCodeTitle')}
      subtitle={step === 1 ? t('auth.forgotPasswordDesc') : t('auth.enterCodeSentDesc')}
      showBack
      topRight={<AuthQuickActions />}
    >
      {step === 1 ? (
        <>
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
            returnKeyType="send"
            onSubmitEditing={handleSendCode}
          />
          <GlassButton
            title={submitting ? t('auth.sending') : t('auth.sendCode')}
            onPress={handleSendCode}
            loading={submitting}
            disabled={submitting}
            fullWidth
            size="lg"
          />
        </>
      ) : (
        <>
          <GlassInput
            label={t('auth.verificationCode')}
            placeholder="------"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            error={codeError}
            keyboardType="number-pad"
            leftIcon={<KeyRound size={20} color={colors.text.tertiary} />}
            maxLength={6}
            returnKeyType="done"
            onSubmitEditing={handleVerify}
          />
          <GlassButton
            title={t('auth.verifyCode')}
            onPress={handleVerify}
            loading={submitting}
            disabled={submitting || code.length !== 6}
            fullWidth
            size="lg"
          />

          <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
            <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginBottom: 4 }}>
              {t('auth.didntReceiveCode')}
            </Text>
            <GlassButton
              title={countdown > 0
                ? t('auth.resendCodeCountdown', { countdown })
                : t('auth.resendCode')}
              onPress={handleResend}
              variant="ghost"
              size="sm"
              disabled={countdown > 0 || submitting}
              textColor={countdown > 0 ? colors.text.tertiary : colors.input.focusBorder}
            />
          </View>
        </>
      )}

      <GlassButton
        title={t('auth.backToLogin')}
        onPress={() => navigation.goBack()}
        variant="outline"
        size="md"
        fullWidth
        style={{ marginTop: spacing.lg }}
      />
    </AuthScaffold>
  );
}
