import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Lock, ShieldAlert } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { authApi } from '@services/api/authApi';
import { useAuthStore } from '@store/authStore';
import { handleApiError } from '@utils/errorHandler';

type AuthStackParamList = {
  Login: undefined;
  ForceChangePassword: { email: string; tempToken?: string };
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ForceChangePassword'>;
type R = RouteProp<AuthStackParamList, 'ForceChangePassword'>;

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;

export default function ForceChangePasswordScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<R>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, spacing, withOpacity } = useTheme();
  const { logout } = useAuthStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ current?: string; newPw?: string; confirm?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!currentPassword) next.current = t('auth.passwordRequired');
    if (!newPassword) next.newPw = t('auth.passwordRequired');
    else if (newPassword.length < 6) next.newPw = t('auth.passwordMinLength');
    else if (!PASSWORD_REGEX.test(newPassword)) next.newPw = t('auth.passwordComplexity');
    if (!confirmPassword) next.confirm = t('auth.confirmPasswordRequired');
    else if (confirmPassword !== newPassword) next.confirm = t('auth.passwordsNotMatch');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.changePassword(
        { currentPassword, newPassword, confirmNewPassword: confirmPassword },
        route.params.tempToken
      );
      if (res.success) {
        await logout();
        Toast.show({ type: 'success', text1: t('auth.changePasswordSuccess') });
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
      title={t('auth.forceChangeTitle')}
      subtitle={t('auth.forceChangeDesc')}
      showBack={false}
      topRight={<AuthQuickActions />}
    >
      <View
        style={{
          alignSelf: 'center',
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: colors.status.warning.light,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.md,
          borderWidth: 1,
          borderColor: withOpacity(colors.status.warning.DEFAULT, 0.2),
        }}
      >
        <ShieldAlert size={36} color={colors.status.warning.DEFAULT} />
      </View>

      <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.sm, textAlign: 'center' }}>
        {route.params.email}
      </Text>

      <GlassInput
        label={t('auth.currentPassword')}
        placeholder={t('auth.currentPasswordPlaceholder')}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        error={errors.current}
        secureTextEntry
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
      />

      <GlassInput
        label={t('auth.newPasswordLabel')}
        placeholder={t('auth.newPasswordPlaceholder')}
        value={newPassword}
        onChangeText={setNewPassword}
        error={errors.newPw}
        secureTextEntry
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
      />

      <GlassInput
        label={t('auth.newPasswordRepeat')}
        placeholder={t('auth.newPasswordRepeatPlaceholder')}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirm}
        secureTextEntry
        leftIcon={<Lock size={20} color={colors.text.tertiary} />}
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
      />

      <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.md }}>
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
    </AuthScaffold>
  );
}
