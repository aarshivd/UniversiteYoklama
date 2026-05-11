import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react-native';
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
  ResetPassword: { email: string; verificationCode: string };
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ResetPassword'>;
type R = RouteProp<AuthStackParamList, 'ResetPassword'>;

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;

export default function ResetPasswordScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<R>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, spacing } = useTheme();

  const { email, verificationCode } = route.params;

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ new?: string; confirm?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: { new?: string; confirm?: string } = {};
    if (!newPassword) next.new = t('auth.passwordRequired');
    else if (newPassword.length < 6) next.new = t('auth.passwordMinLength');
    else if (!PASSWORD_REGEX.test(newPassword)) next.new = t('auth.passwordComplexity');

    if (!confirmPassword) next.confirm = t('auth.confirmPasswordRequired');
    else if (confirmPassword !== newPassword) next.confirm = t('auth.passwordsNotMatch');

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.setNewPassword({ email, verificationCode, newPassword });
      if (res.success) {
        Toast.show({ type: 'success', text1: t('auth.passwordResetSuccess') });
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.passwordChangeFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScaffold
      title={t('auth.newPasswordTitle')}
      subtitle={t('auth.newPasswordDesc')}
      showBack
      topRight={<AuthQuickActions />}
    >
      <GlassInput
        label={t('auth.newPasswordLabel')}
        placeholder={t('auth.newPasswordPlaceholder')}
        value={newPassword}
        onChangeText={setNewPassword}
        error={errors.new}
        secureTextEntry
        autoComplete="password-new"
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
        returnKeyType="next"
      />

      <GlassInput
        label={t('auth.confirmPassword')}
        placeholder={t('auth.confirmPasswordPlaceholder')}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirm}
        secureTextEntry
        autoComplete="password-new"
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />

      <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.sm }}>
        {t('auth.passwordRequirements')}
      </Text>

      <GlassButton
        title={submitting ? t('auth.passwordChanging') : t('auth.changePasswordBtn')}
        onPress={handleSubmit}
        loading={submitting}
        disabled={submitting}
        fullWidth
        size="lg"
      />

      <GlassButton
        title={t('auth.backToForgotPassword')}
        onPress={() => navigation.goBack()}
        variant="outline"
        size="md"
        fullWidth
        style={{ marginTop: spacing.lg }}
      />
    </AuthScaffold>
  );
}
