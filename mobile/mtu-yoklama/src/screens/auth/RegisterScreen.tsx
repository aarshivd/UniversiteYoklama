import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, User as UserIcon, Hash, GraduationCap, Building2 } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { AuthScaffold } from '@components/scaffolds/AuthScaffold';
import { GlassInput } from '@components/glass/GlassInput';
import { GlassButton } from '@components/glass/GlassButton';
import { SearchablePicker } from '@components/glass/SearchablePicker';
import { AuthQuickActions } from '@components/glass/AuthQuickActions';
import { useTheme } from '@theme/ThemeContext';
import { authApi } from '@services/api/authApi';
import { handleApiError } from '@utils/errorHandler';
import type { Faculty, Department, RegisterData } from '@/types/auth.types';

type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

type UserTypeOption = 'Student' | 'Teacher';
type Step = 1 | 2 | 3 | 4;

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;

interface FormState {
  userType: UserTypeOption | null;
  firstName: string;
  lastName: string;
  email: string;
  studentNumber: string;
  facultyId: number | null;
  departmentId: number | null;
  password: string;
  confirmPassword: string;
}

const INITIAL: FormState = {
  userType: null,
  firstName: '',
  lastName: '',
  email: '',
  studentNumber: '',
  facultyId: null,
  departmentId: null,
  password: '',
  confirmPassword: '',
};

export default function RegisterScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();

  const [step, setStep] = useState<Step>(1);
  const [data, setData] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState | 'code', string>>>({});
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const list = await authApi.getFaculties();
        setFaculties(list);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    if (data.facultyId == null) {
      setDepartments([]);
      return;
    }
    void (async () => {
      try {
        const list = await authApi.getDepartments(data.facultyId!);
        setDepartments(list);
      } catch {
        setDepartments([]);
      }
    })();
  }, [data.facultyId]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const validate = (current: Step): boolean => {
    const next: typeof errors = {};
    if (current === 1 && !data.userType) next.userType = t('auth.selectAccountTypeErr');
    if (current === 2) {
      if (!data.firstName.trim()) next.firstName = t('auth.firstNameRequired');
      if (!data.lastName.trim()) next.lastName = t('auth.lastNameRequired');
      if (!data.email.trim()) next.email = t('auth.emailRequired');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
        next.email = t('auth.emailInvalid');
      }
      if (data.userType === 'Student' && !data.studentNumber.trim()) {
        next.studentNumber = t('auth.studentNumberRequired');
      }
      if (data.facultyId == null) next.facultyId = t('auth.facultyRequired');
      if (data.departmentId == null) next.departmentId = t('auth.departmentRequired');
    }
    if (current === 3) {
      if (!data.password) next.password = t('auth.passwordRequired');
      else if (!PASSWORD_REGEX.test(data.password)) next.password = t('auth.passwordComplexity');
      if (!data.confirmPassword) next.confirmPassword = t('auth.confirmPasswordRequired');
      else if (data.confirmPassword !== data.password) {
        next.confirmPassword = t('auth.passwordsNotMatch');
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = async () => {
    if (!validate(step)) return;
    if (step === 2) {
      // Step 2 → 3 geçişinde email/öğrenci no/fakülte uygunluk kontrolü.
      // Kullanıcı şifre yazmadan önce duplikasyonu burada yakalıyoruz.
      setSubmitting(true);
      try {
        const res = await authApi.checkRegistrationAvailability({
          email: data.email.trim(),
          userType: data.userType ?? undefined,
          studentNumber:
            data.userType === 'Student' && data.studentNumber.trim()
              ? data.studentNumber.trim()
              : undefined,
          facultyId: data.facultyId ?? undefined,
          departmentId: data.departmentId ?? undefined,
        });
        if (!res.success) {
          const message = res.message ?? t('auth.codeSendFailed');
          // Hata tipini mesaja göre uygun alana bağla
          const lower = message.toLowerCase();
          if (lower.includes('öğrenci numarası')) {
            setErrors((prev) => ({ ...prev, studentNumber: message }));
          } else if (lower.includes('fakülte') || lower.includes('bölüm')) {
            setErrors((prev) => ({ ...prev, facultyId: message }));
          } else {
            setErrors((prev) => ({ ...prev, email: message }));
          }
          return;
        }
        setStep(3);
      } catch (err) {
        handleApiError(err);
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (step === 3) {
      setSubmitting(true);
      try {
        const payload: RegisterData = {
          email: data.email.trim(),
          password: data.password,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          userType: data.userType!,
          facultyId: data.facultyId!,
          departmentId: data.departmentId!,
          ...(data.userType === 'Student' && { studentNumber: data.studentNumber.trim() }),
        };
        const res = await authApi.sendRegistrationCode(payload);
        if (res.success) {
          setStep(4);
          Toast.show({ type: 'success', text1: t('auth.codeSent') });
        } else {
          Toast.show({ type: 'error', text1: res.message ?? t('auth.codeSendFailed') });
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setStep((s) => ((s + 1) as Step));
  };

  const handleBack = () => {
    if (step === 1) navigation.goBack();
    else setStep((s) => ((s - 1) as Step));
  };

  const handleVerify = async () => {
    if (code.length !== 6) {
      setErrors({ code: t('auth.codeHint') });
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.verifyEmailAndRegister({
        email: data.email.trim(),
        verificationCode: code,
      });
      if (res.success) {
        Toast.show({ type: 'success', text1: t('auth.registerSuccess') });
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      } else {
        Toast.show({ type: 'error', text1: res.message ?? t('auth.verificationFailed') });
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScaffold
      title={t('auth.register')}
      subtitle={t(`auth.step${step}Title`)}
      showBack
      onBack={handleBack}
      topRight={<AuthQuickActions />}
      headerExtra={<StepDots current={step} total={4} />}
    >
      {step === 1 && (
        <View>
          <Text
            style={{
              fontSize: fs.body,
              fontWeight: fw.semibold,
              color: colors.text.primary,
              marginBottom: spacing.md,
              textAlign: 'center',
            }}
          >
            {t('auth.userType')}
          </Text>
          {(['Student', 'Teacher'] as UserTypeOption[]).map((opt) => {
            const selected = data.userType === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => update('userType', opt)}
                style={{
                  padding: spacing.md,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: selected ? colors.input.focusBorder : colors.input.border,
                  backgroundColor: selected ? colors.glass.backgroundMedium : 'transparent',
                  marginBottom: spacing.sm,
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text style={{ fontSize: fs.body, fontWeight: fw.semibold, color: colors.text.primary }}>
                  {opt === 'Student' ? t('roles.Student') : t('roles.Teacher')}
                </Text>
                <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 4 }}>
                  {opt === 'Student' ? t('auth.studentRegisterDesc') : t('auth.teacherRegisterDesc')}
                </Text>
              </Pressable>
            );
          })}
          {errors.userType && (
            <Text style={{ color: colors.status.error.DEFAULT, fontSize: fs.small }}>
              {errors.userType}
            </Text>
          )}
        </View>
      )}

      {step === 2 && (
        <View>
          <GlassInput
            label={t('auth.firstName')}
            placeholder={t('auth.firstNamePlaceholder')}
            value={data.firstName}
            onChangeText={(v) => update('firstName', v)}
            error={errors.firstName}
            leftIcon={<UserIcon size={20} color={colors.text.tertiary} />}
          />
          <GlassInput
            label={t('auth.lastName')}
            placeholder={t('auth.lastNamePlaceholder')}
            value={data.lastName}
            onChangeText={(v) => update('lastName', v)}
            error={errors.lastName}
            leftIcon={<UserIcon size={20} color={colors.text.tertiary} />}
          />
          <GlassInput
            label={t('auth.email')}
            placeholder={t('auth.emailPlaceholder')}
            value={data.email}
            onChangeText={(v) => update('email', v)}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            leftIcon={<Mail size={20} color={colors.text.tertiary} />}
          />
          {data.userType === 'Student' && (
            <GlassInput
              label={t('auth.studentNumberLabel')}
              placeholder={t('auth.studentNumberPlaceholder')}
              value={data.studentNumber}
              onChangeText={(v) => update('studentNumber', v)}
              error={errors.studentNumber}
              leftIcon={<Hash size={20} color={colors.text.tertiary} />}
            />
          )}

          <SearchablePicker<Faculty>
            label={t('auth.faculty')}
            placeholder={t('auth.selectFacultyPlaceholder')}
            items={faculties}
            selectedId={data.facultyId}
            onSelect={(f) => {
              update('facultyId', f.id);
              update('departmentId', null);
            }}
            getId={(f) => f.id}
            getLabel={(f) => f.name}
            leftIcon={<Building2 size={20} color={colors.text.tertiary} />}
            error={errors.facultyId}
          />

          <SearchablePicker<Department>
            label={t('auth.department')}
            placeholder={t('auth.selectDepartmentPlaceholder')}
            items={departments}
            selectedId={data.departmentId}
            onSelect={(d) => update('departmentId', d.id)}
            getId={(d) => d.id}
            getLabel={(d) => d.name}
            leftIcon={<GraduationCap size={20} color={colors.text.tertiary} />}
            disabled={data.facultyId == null}
            emptyText={data.facultyId == null ? t('auth.selectDeptFirst') : t('common.noResults')}
            error={errors.departmentId}
          />
        </View>
      )}

      {step === 3 && (
        <View>
          <GlassInput
            label={t('auth.password')}
            placeholder={t('auth.passwordPlaceholder')}
            value={data.password}
            onChangeText={(v) => update('password', v)}
            error={errors.password}
            secureTextEntry
            autoComplete="password-new"
            leftIcon={<Lock size={20} color={colors.text.tertiary} />}
          />
          <GlassInput
            label={t('auth.confirmPassword')}
            placeholder={t('auth.confirmPasswordPlaceholder')}
            value={data.confirmPassword}
            onChangeText={(v) => update('confirmPassword', v)}
            error={errors.confirmPassword}
            secureTextEntry
            autoComplete="password-new"
            leftIcon={<Lock size={20} color={colors.text.tertiary} />}
          />
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.xs }}>
            {t('auth.passwordRequirements')}
          </Text>
        </View>
      )}

      {step === 4 && (
        <View>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: spacing.md, textAlign: 'center' }}>
            {data.email} {t('auth.verificationSentTo')}
          </Text>
          <GlassInput
            label={t('auth.verificationCode')}
            placeholder="------"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            error={errors.code}
            keyboardType="number-pad"
            maxLength={6}
            onSubmitEditing={handleVerify}
            returnKeyType="done"
          />
        </View>
      )}

      {step === 1 ? (
        <View style={{ marginTop: spacing.xs, gap: spacing.sm }}>
          <GlassButton
            title={t('auth.continueBtn')}
            onPress={handleNext}
            loading={submitting}
            disabled={submitting}
            fullWidth
          />
          <GlassButton
            title={t('auth.backToLogin')}
            onPress={handleBack}
            variant="outline"
            fullWidth
          />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
          <GlassButton
            title={t('common.back')}
            onPress={handleBack}
            variant="outline"
            fullWidth
            style={{ flex: 1 }}
          />
          <GlassButton
            title={
              step === 4
                ? submitting ? t('auth.biometricWaiting') : t('auth.verifyCode')
                : step === 3
                  ? submitting ? t('auth.sending') : t('auth.sendCode')
                  : t('auth.continueBtn')
            }
            onPress={step === 4 ? handleVerify : handleNext}
            loading={submitting}
            disabled={submitting}
            fullWidth
            style={{ flex: 1 }}
          />
        </View>
      )}
    </AuthScaffold>
  );
}

function StepDots({ current, total }: { current: number; total: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
      {Array.from({ length: total }).map((_, i) => {
        const idx = i + 1;
        const isActive = idx === current;
        const isCompleted = idx < current;
        const color = isCompleted
          ? colors.accent.stepCompleted
          : isActive
            ? colors.accent.stepActive
            : colors.accent.stepPending;
        return (
          <View
            key={i}
            style={{
              width: isActive ? 24 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: color,
            }}
          />
        );
      })}
    </View>
  );
}
