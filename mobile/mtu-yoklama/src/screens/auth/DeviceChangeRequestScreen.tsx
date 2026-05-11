import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import * as DocumentPicker from 'expo-document-picker';
import { Mail, KeyRound, FileText, X, CheckCircle2, Upload } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { authApi } from '@services/api/authApi';
import { handleApiError } from '@utils/errorHandler';
import { useBiometricStepUp } from '@hooks/useBiometricStepUp';
import { deviceInfoService } from '@services/security/deviceInfo';
import { useAuthStore } from '@store/authStore';
import type { DeviceChangeDocument } from '@/types/auth.types';

type AuthStackParamList = {
  Login: undefined;
  DeviceChangeRequest: { email?: string } | undefined;
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'DeviceChangeRequest'>;
type Step = 0 | 1 | 2 | 3 | 4;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const RESEND_COOLDOWN = 60;

export default function DeviceChangeRequestScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();

  const { requireBiometry } = useBiometricStepUp();
  const { user } = useAuthStore();
  const loggedInEmail = user?.email ?? '';

  // Step 0: Onay ekranı (logged-in user için kayıtlı email gösterilir + "Kodu Gönder")
  // Step 1: Email girişi (logged-out user)
  // Step 2: OTP doğrulama, Step 3: sebep+belge+biometric, Step 4: success
  const [step, setStep] = useState<Step>(loggedInEmail ? 0 : 1);
  const [email, setEmail] = useState(loggedInEmail);
  const [code, setCode] = useState('');
  const [verifiedToken, setVerifiedToken] = useState('');
  const [reason, setReason] = useState('');
  const [document, setDocument] = useState<DeviceChangeDocument | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [requestId, setRequestId] = useState<number | undefined>();

  useEffect(() => {
    if (step !== 2 || countdown <= 0) return;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [step, countdown]);

  const handleSendCode = async () => {
    setErrors({});
    const trimmed = email.trim();
    if (!trimmed) {
      setErrors({ email: t('auth.emailRequired') });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrors({ email: t('auth.emailInvalid') });
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.sendDeviceChangeCode({ email: trimmed });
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

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      setErrors({ code: t('auth.codeHint') });
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.verifyDeviceChangeCode({
        email: email.trim(),
        verificationCode: code,
      });
      if (res.success && res.verifiedToken) {
        setVerifiedToken(res.verifiedToken);
        setStep(3);
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.codeVerifyFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ALLOWED_TYPES,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      if (asset.size && asset.size > MAX_SIZE_BYTES) {
        Toast.show({ type: 'error', text1: t('auth.fileSizeError') });
        return;
      }
      if (asset.mimeType && !ALLOWED_TYPES.includes(asset.mimeType)) {
        Toast.show({ type: 'error', text1: t('auth.fileFormatError') });
        return;
      }
      setDocument({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? 'application/octet-stream',
      });
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleSubmitRequest = async () => {
    if (reason.trim().length < 10) {
      setErrors({ reason: t('auth.reasonMinLength') });
      return;
    }
    const biometricOk = await requireBiometry('device_change', { strict: true });
    if (!biometricOk) {
      return;
    }
    setSubmitting(true);
    try {
      const [fingerprint, readableModel] = await Promise.all([
        deviceInfoService.getFingerprint(),
        deviceInfoService.getReadableModel(),
      ]);
      const res = await authApi.submitDeviceChangeRequest({
        email: email.trim(),
        verifiedToken,
        reason: reason.trim(),
        newDeviceFingerprint: fingerprint,
        newDeviceName: readableModel,
        ...(document && { document }),
      });
      if (res.success) {
        setRequestId(res.requestId);
        setStep(4);
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.requestSendFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    if (step === 0) {
      // Onay ekranı — logged-in user için kayıtlı email read-only gösterilir
      // ve "Kodu Gönder" butonuna basılana kadar OTP gönderimi yapılmaz.
      return (
        <>
          <View
            style={{
              padding: spacing.md,
              borderRadius: 12,
              backgroundColor: colors.glass.backgroundMedium,
              borderWidth: 1,
              borderColor: colors.input.border,
              marginBottom: spacing.md,
            }}
          >
            <Text style={{ fontSize: fs.small, color: colors.text.secondary, marginBottom: spacing.sm, lineHeight: 18 }}>
              {t('auth.deviceChangeConfirmMessage')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: spacing.sm }}>
              <Mail size={18} color={colors.input.focusBorder} />
              <Text style={{ color: colors.text.primary, fontWeight: fw.semibold, flex: 1 }} numberOfLines={1}>
                {loggedInEmail}
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: colors.text.tertiary, lineHeight: 16 }}>
              {t('auth.deviceChangeConfirmTtl')}
            </Text>
          </View>

          <GlassButton
            title={submitting ? t('auth.sending') : t('auth.deviceChangeSendCode')}
            onPress={() => void handleSendCode()}
            loading={submitting}
            disabled={submitting}
            fullWidth
            size="lg"
          />
          <GlassButton
            title={t('common.cancel')}
            onPress={() => navigation.goBack()}
            variant="ghost"
            fullWidth
            size="md"
          />
        </>
      );
    }
    if (step === 1) {
      return (
        <>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.md, textAlign: 'center' }}>
            {t('auth.verifyIdentityDesc')}
          </Text>
          <GlassInput
            label={t('auth.email')}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Mail size={20} color={colors.text.tertiary} />}
          />
          <GlassButton
            title={submitting ? t('auth.sending') : t('auth.sendVerificationCode')}
            onPress={handleSendCode}
            loading={submitting}
            disabled={submitting}
            fullWidth
            size="lg"
          />
        </>
      );
    }
    if (step === 2) {
      return (
        <>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.md, textAlign: 'center' }}>
            {t('auth.enterOtpDesc')}
          </Text>
          <GlassInput
            label={t('auth.verificationCode')}
            placeholder="------"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            error={errors.code}
            keyboardType="number-pad"
            leftIcon={<KeyRound size={20} color={colors.text.tertiary} />}
            maxLength={6}
          />
          <GlassButton
            title={t('auth.verifyCode')}
            onPress={handleVerifyCode}
            loading={submitting}
            disabled={submitting || code.length !== 6}
            fullWidth
            size="lg"
          />
          <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
            <GlassButton
              title={countdown > 0
                ? t('auth.resendCodeCountdown', { countdown })
                : t('auth.resendCode')}
              onPress={handleSendCode}
              variant="ghost"
              size="sm"
              disabled={countdown > 0 || submitting}
              textColor={countdown > 0 ? colors.text.tertiary : colors.input.focusBorder}
            />
          </View>
        </>
      );
    }
    if (step === 3) {
      return (
        <>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.md, textAlign: 'center' }}>
            {t('auth.enterChangeReasonDesc')}
          </Text>
          <GlassInput
            label={t('auth.changeReason')}
            placeholder={t('auth.changeReasonPlaceholder')}
            value={reason}
            onChangeText={setReason}
            error={errors.reason}
            multiline
            maxLength={500}
          />

          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs }}>
            {t('auth.uploadDocument')}
          </Text>

          {document ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.input.border,
                marginBottom: spacing.md,
                gap: 8,
              }}
            >
              <FileText size={20} color={colors.input.focusBorder} />
              <Text style={{ flex: 1, color: colors.text.primary }} numberOfLines={1}>
                {document.name}
              </Text>
              <Pressable onPress={() => setDocument(null)} hitSlop={8}>
                <X size={18} color={colors.status.error.DEFAULT} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={handlePickFile}
              style={{
                alignItems: 'center',
                padding: spacing.md,
                borderRadius: 12,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.input.border,
                marginBottom: spacing.sm,
              }}
            >
              <Upload size={24} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary, marginTop: 6, fontSize: fs.small }}>
                {t('auth.clickToSelectFile')}
              </Text>
              <Text style={{ color: colors.text.tertiary, marginTop: 2, fontSize: fs.small }}>
                {t('auth.allowedFormatsHint')}
              </Text>
            </Pressable>
          )}

          <GlassButton
            title={submitting ? t('auth.sending') : t('auth.sendRequest')}
            onPress={handleSubmitRequest}
            loading={submitting}
            disabled={submitting}
            fullWidth
            size="lg"
          />
        </>
      );
    }
    return (
      <View style={{ alignItems: 'center' }}>
        <CheckCircle2 size={56} color={colors.status.success.DEFAULT} />
        <Text
          style={{
            fontSize: fs.h3,
            fontWeight: fw.semibold,
            color: colors.text.primary,
            marginTop: spacing.sm,
            textAlign: 'center',
          }}
        >
          {t('auth.requestSent')}
        </Text>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: spacing.xs, textAlign: 'center' }}>
          {t('auth.requestSentDesc')}
        </Text>
        {requestId !== undefined && (
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: spacing.xs }}>
            #{requestId}
          </Text>
        )}
        <GlassButton
          title={t('auth.goToLoginPage')}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Login' }] })}
          fullWidth
          size="lg"
          style={{ marginTop: spacing.md }}
        />
      </View>
    );
  };

  return (
    <AuthScaffold
      title={t('auth.deviceChangeRequest')}
      subtitle={t('auth.deviceChangeProgress', { step, total: 4 })}
      showBack
      topRight={<AuthQuickActions />}
    >
      {renderStep()}
    </AuthScaffold>
  );
}
