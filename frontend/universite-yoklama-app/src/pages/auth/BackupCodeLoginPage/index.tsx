'use client';

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Key, ArrowLeft, ShieldCheck, AlertCircle, ArrowRight, Clock, Smartphone } from 'lucide-react';

import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { authApi } from '@/services/api/authApi';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useToastActions } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { cn } from '@/utils/cn';

interface FormErrors {
  email?: string;
  password?: string;
  backupCode?: string;
}

type BackupLoginMode = 'temp' | 'rebind';

export default function BackupCodeLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const { warning: toastWarning, success: toastSuccess } = useToastActions();
  const { setAuthFromExternal } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [backupCode, setBackupCode] = useState('');
  const [mode, setMode] = useState<BackupLoginMode>('temp');
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (!email.trim()) next.email = t('auth.emailRequired');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t('auth.emailInvalid');
    if (!password) next.password = t('auth.passwordRequired');
    const code = backupCode.trim();
    if (!code) next.backupCode = t('auth.backupCodeInvalid');
    else if (code.length !== 8) next.backupCode = t('auth.backupCodeInvalid');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      toastSuccess(t('auth.backupCodeLoginSuccess'));

      if (typeof res.remainingBackupCodes === 'number' && res.backupCodeLowWarning) {
        toastWarning(t('auth.backupCodeLowWarning', { count: res.remainingBackupCodes }));
      }

      if (mode === 'temp' && res.token && res.user) {
        await setAuthFromExternal(res.token, res.user);
        navigate('/student/dashboard', { replace: true });
        return;
      }

      if (res.registrationOptionsJson) {
        navigate('/device-binding', {
          replace: true,
          state: {
            email: email.trim(),
            registrationOptionsJson: res.registrationOptionsJson,
          },
        });
        return;
      }

      setApiError(t('auth.genericError'));
    } catch (err) {
      const friendly = handleApiError(err);
      setApiError(friendly || t('auth.genericError'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderModeOption = (
    optionMode: BackupLoginMode,
    Icon: typeof Clock,
    title: string,
    subtitle: string,
  ) => {
    const selected = mode === optionMode;
    return (
      <button
        type="button"
        onClick={() => setMode(optionMode)}
        className={cn(
          'flex items-start gap-3 p-3 rounded-xl border w-full text-left transition-colors',
          selected
            ? 'bg-mtu-turquoise-50 border-mtu-turquoise-300 dark:bg-mtu-turquoise-900/20 dark:border-mtu-turquoise-500/40'
            : 'bg-white dark:bg-mtu-navy-900/40 border-mtu-gray-200 dark:border-mtu-gray-700 hover:border-mtu-turquoise-200',
        )}
      >
        <Icon
          className={cn(
            'w-5 h-5 shrink-0 mt-0.5',
            selected ? 'text-mtu-turquoise-600' : 'text-mtu-gray-500',
          )}
        />
        <div className="flex-1">
          <p className={cn('font-semibold text-sm', selected ? 'text-mtu-turquoise-700 dark:text-mtu-turquoise-300' : 'text-mtu-navy-900 dark:text-white')}>
            {title}
          </p>
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        </div>
        <span
          className={cn(
            'w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center',
            selected ? 'border-mtu-turquoise-500' : 'border-mtu-gray-400',
          )}
        >
          {selected && <span className="w-2 h-2 rounded-full bg-mtu-turquoise-500" />}
        </span>
      </button>
    );
  };

  return (
    <div className="w-full">
      {}
      <div className="mb-6">
        <Link
          to="/login"
          className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm mb-4"
          aria-label={t('auth.backToLogin')}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('auth.loginButton')}</span>
        </Link>

        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-mtu-turquoise-100 mb-4">
            <ShieldCheck className="w-8 h-8 text-mtu-turquoise-600" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-800">{t('auth.backupCodeLoginTitle')}</h2>
          <p className="text-mtu-navy-400 text-sm mt-1">{t('auth.backupCodeLoginDesc')}</p>
        </div>
      </div>

      <motion.form
        onSubmit={handleSubmit}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3 }}
        className="space-y-4"
        noValidate
      >
        {apiError && (
          <div
            className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200"
            role="alert"
            aria-live="polite"
          >
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-red-700 text-sm">{apiError}</p>
          </div>
        )}

        <Input
          type="email"
          label={t('auth.email')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ornek@ozal.edu.tr"
          leftIcon={Mail}
          error={errors.email}
          autoComplete="email"
          autoCapitalize="none"
          required
        />

        <Input
          type="password"
          label={t('auth.password')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          leftIcon={Lock}
          error={errors.password}
          autoComplete="current-password"
          required
        />

        <Input
          type="text"
          label={t('auth.backupCodeLabel')}
          value={backupCode}
          onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
          placeholder={t('auth.backupCodePlaceholder')}
          leftIcon={Key}
          error={errors.backupCode}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          maxLength={8}
          inputMode="text"
          style={{ letterSpacing: '0.15em', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
          required
        />

        {}
        <div className="space-y-2">
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-300 ml-1">
            {t('auth.backupCodeModeLabel')}
          </label>
          {renderModeOption(
            'temp',
            Clock,
            t('auth.backupCodeModeTemp'),
            t('auth.backupCodeModeTempDesc'),
          )}
          {renderModeOption(
            'rebind',
            Smartphone,
            t('auth.backupCodeModeRebind'),
            t('auth.backupCodeModeRebindDesc'),
          )}
        </div>

        <Button
          type="submit"
          variant="secondary"
          fullWidth
          size="lg"
          isLoading={submitting}
          loadingText={t('auth.loggingIn')}
          rightIcon={ArrowRight}
        >
          {t('auth.login')}
        </Button>

        <p className="text-center text-xs text-mtu-navy-400">
          {t('auth.deviceChangeRequest')}:{' '}
          <Link to="/device-change-request" className="text-mtu-turquoise-600 hover:underline">
            {t('auth.deviceChangeRequest')}
          </Link>
        </p>
      </motion.form>
    </div>
  );
}

