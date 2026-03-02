'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

// Step Components
import AccountTypeStep from './AccountTypeStep';
import PersonalInfoStep from './PersonalInfoStep';
import SecurityStep from './SecurityStep';
import VerificationStep from './VerificationStep';

// Context
import { useAuth } from '@/contexts/AuthContext';

// Hooks
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Utils
import { cn } from '@/utils/cn';
import { handleApiError } from '@/utils/errorHandler';

// ============================================================================
// TYPES
// ============================================================================
export type UserType = 'Student' | 'Teacher';

export interface RegisterFormState {
  // Step 1
  userType: UserType | null;
  // Step 2
  firstName: string;
  lastName: string;
  email: string;
  studentNumber: string;
  facultyId: number | null;
  departmentId: number | null;
  // Step 3
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface StepProps {
  data: RegisterFormState;
  onChange: <K extends keyof RegisterFormState>(key: K, value: RegisterFormState[K]) => void;
  onNext: () => void;
  onBack: () => void;
  errors: Partial<Record<keyof RegisterFormState, string>>;
}

// ============================================================================
// CONSTANTS
// ============================================================================
const TOTAL_STEPS = 4;

const stepTitles: Record<number, { title: string; subtitle: string }> = {
  1: { title: 'Hesap Türü', subtitle: 'Nasıl kayıt olmak istiyorsunuz?' },
  2: { title: 'Kişisel Bilgiler', subtitle: 'Bilgilerinizi doldurun' },
  3: { title: 'Güvenlik', subtitle: 'Şifrenizi oluşturun' },
  4: { title: 'Doğrulama', subtitle: 'E-postanızı doğrulayın' },
};

// Helper function to safely get step title
const getStepTitle = (step: number) => {
  return stepTitles[step] ?? { title: '', subtitle: '' };
};

// ============================================================================
// COMPONENT
// ============================================================================
export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, verifyEmail, isLoading } = useAuth();

  // Accessibility: Reduced motion preference
  const reducedMotion = usePrefersReducedMotion();

  // Dynamic animation variants based on reduced motion preference
  const slideVariants = {
    enter: (direction: number) => reducedMotion
      ? { opacity: 0 }
      : { x: direction > 0 ? 100 : -100, opacity: 0 },
    center: reducedMotion
      ? { opacity: 1 }
      : { x: 0, opacity: 1 },
    exit: (direction: number) => reducedMotion
      ? { opacity: 0 }
      : { x: direction < 0 ? 100 : -100, opacity: 0 },
  };

  // Step state
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof RegisterFormState, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Form data state
  const [formData, setFormData] = useState<RegisterFormState>({
    userType: null,
    firstName: '',
    lastName: '',
    email: '',
    studentNumber: '',
    facultyId: null,
    departmentId: null,
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  // Handle field change
  const handleChange = useCallback(<K extends keyof RegisterFormState>(
    key: K,
    value: RegisterFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    // Clear error for this field
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    setApiError(null);
  }, [errors]);

  // Validate step 1
  const validateStep1 = (): boolean => {
    if (!formData.userType) {
      setErrors({ userType: 'Hesap türü seçiniz' });
      return false;
    }
    return true;
  };

  // Validate step 2
  const validateStep2 = (): boolean => {
    const newErrors: Partial<Record<keyof RegisterFormState, string>> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'Ad gereklidir';
    } else if (!/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/.test(formData.firstName)) {
      newErrors.firstName = 'Ad sadece harf içermelidir';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Soyad gereklidir';
    } else if (!/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/.test(formData.lastName)) {
      newErrors.lastName = 'Soyad sadece harf içermelidir';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'E-posta gereklidir';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Geçerli bir e-posta adresi giriniz';
    } else if (!formData.email.toLowerCase().endsWith('@ozal.edu.tr')) {
      newErrors.email = 'Sadece @ozal.edu.tr uzantılı e-posta adresleri ile kayıt olunabilir';
    }

    if (formData.userType === 'Student' && !formData.studentNumber.trim()) {
      newErrors.studentNumber = 'Öğrenci numarası gereklidir';
    }

    if (!formData.facultyId) {
      newErrors.facultyId = 'Fakülte seçimi gereklidir';
    }

    if (!formData.departmentId) {
      newErrors.departmentId = 'Bölüm seçimi gereklidir';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validate step 3
  const validateStep3 = (): boolean => {
    const newErrors: Partial<Record<keyof RegisterFormState, string>> = {};

    if (!formData.password) {
      newErrors.password = 'Şifre gereklidir';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Şifre en az 6 karakter olmalıdır';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Şifre tekrarı gereklidir';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Şifreler eşleşmiyor';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle next step
  const handleNext = async () => {
    setApiError(null);

    // Validate current step
    let isValid = false;
    switch (currentStep) {
      case 1:
        isValid = validateStep1();
        break;
      case 2:
        isValid = validateStep2();
        break;
      case 3:
        isValid = validateStep3();
        if (isValid) {
          // Submit registration and send verification code
          setIsSubmitting(true);
          try {
            const response = await register({
              firstName: formData.firstName,
              lastName: formData.lastName,
              email: formData.email,
              password: formData.password,
              userType: formData.userType!,
              studentNumber: formData.userType === 'Student' ? formData.studentNumber : undefined,
              facultyId: formData.facultyId!,
              departmentId: formData.departmentId!,
            });

            if (response.success) {
              // Move to verification step
              setDirection(1);
              setCurrentStep(4);
            } else {
              setApiError(response.message || 'Kayıt işlemi başarısız oldu.');
              isValid = false;
            }
          } catch (error: unknown) {
            const message = handleApiError(error, {
              showToast: false,
              defaultMessage: 'Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin.',
            });
            setApiError(message);
            isValid = false;
          } finally {
            setIsSubmitting(false);
          }
          return;
        }
        break;
      default:
        isValid = true;
    }

    if (isValid && currentStep < TOTAL_STEPS) {
      setDirection(1);
      setCurrentStep((prev) => prev + 1);
    }
  };

  // Handle back step
  const handleBack = () => {
    if (currentStep > 1) {
      setDirection(-1);
      setCurrentStep((prev) => prev - 1);
      setErrors({});
      setApiError(null);
    }
  };

  // Handle verification complete
  const handleVerificationComplete = async (code: string): Promise<{ success: boolean; message?: string }> => {
    setIsSubmitting(true);
    setApiError(null);

    try {
      const response = await verifyEmail({
        email: formData.email,
        verificationCode: code,
      });

      if (!response.success) {
        return { success: false, message: response.message || 'Doğrulama başarısız oldu.' };
      }

      // Redirect to login page — user must login manually for WebAuthn device registration
      navigate('/login', { state: { registrationSuccess: true }, replace: true });
      return { success: true };
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Doğrulama başarısız oldu.',
      });
      return { success: false, message };
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle resend code
  const handleResendCode = async (): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        userType: formData.userType!,
        studentNumber: formData.userType === 'Student' ? formData.studentNumber : undefined,
        facultyId: formData.facultyId!,
        departmentId: formData.departmentId!,
      });

      if (response.success) {
        return { success: true, message: 'Doğrulama kodu tekrar gönderildi.' };
      }
      return { success: false, message: response.message || 'Kod gönderilemedi.' };
    } catch (error: unknown) {
      const message = handleApiError(error, {
        showToast: false,
        defaultMessage: 'Kod gönderilemedi.',
      });
      return { success: false, message };
    }
  };

  // Step props
  const stepProps: StepProps = {
    data: formData,
    onChange: handleChange,
    onNext: handleNext,
    onBack: handleBack,
    errors,
  };

  // Render current step
  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <AccountTypeStep {...stepProps} />;
      case 2:
        return <PersonalInfoStep {...stepProps} isLoading={isLoading || isSubmitting} />;
      case 3:
        return <SecurityStep {...stepProps} isLoading={isLoading || isSubmitting} apiError={apiError} />;
      case 4:
        return (
          <VerificationStep
            email={formData.email}
            onVerify={handleVerificationComplete}
            onResend={handleResendCode}
            onBack={handleBack}
            isLoading={isLoading || isSubmitting}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full">
      {/* Header with Back Button & Progress */}
      <div className="mb-6">
        {/* Back / Login Link */}
        <div className="flex items-center justify-between mb-4">
          {currentStep > 1 ? (
            <button
              onClick={handleBack}
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label="Önceki adıma geri dön"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Geri</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1 text-mtu-navy-400 hover:text-mtu-navy-700 transition-colors text-sm"
              aria-label="Giriş sayfasına git"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Giriş Yap</span>
            </Link>
          )}

          <span className="text-mtu-gray-400 text-sm">
            {currentStep}/{TOTAL_STEPS}
          </span>
        </div>

        {/* Progress Indicator */}
        <div className="mb-4">
          <progress
            value={currentStep}
            max={TOTAL_STEPS}
            aria-label={`Kayıt ilerlemesi: Adım ${currentStep} / ${TOTAL_STEPS} - ${getStepTitle(currentStep).title}`}
            className="sr-only"
          />
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((step) => {
              const isActive = currentStep === step;
              const isCompleted = currentStep > step;
              const stepScale = isActive && !reducedMotion ? 1.2 : 1;

              return (
                <motion.div
                  key={step}
                  className={cn(
                    'w-2.5 h-2.5 rounded-full transition-all duration-300',
                    isCompleted || isActive
                      ? 'bg-mtu-turquoise-500 shadow-lg shadow-mtu-turquoise-500/50'
                      : 'bg-mtu-navy-200/40'
                  )}
                  initial={false}
                  animate={{ scale: stepScale }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                />
              );
            })}
          </div>
        </div>

        {/* Step Title */}
        <div className="text-center">
          <h2 className="text-xl font-bold text-mtu-navy-800">
            {getStepTitle(currentStep).title}
          </h2>
          <p className="text-mtu-navy-400 text-sm mt-1">
            {getStepTitle(currentStep).subtitle}
          </p>
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={reducedMotion
            ? { duration: 0 }
            : {
                x: { type: 'spring', stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 },
              }
          }
        >
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* Login Link - Only on step 1 */}
      {currentStep === 1 && (
        <p className="text-center text-mtu-navy-400 text-sm mt-6">
          Zaten hesabınız var mı?{' '}
          <Link
            to="/login"
            className="text-mtu-turquoise-600 hover:text-mtu-turquoise-500 hover:underline transition-colors font-medium"
          >
            Giriş Yap
          </Link>
        </p>
      )}
    </div>
  );
}
