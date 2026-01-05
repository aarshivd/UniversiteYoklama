import { useForm } from 'react-hook-form';
import type { UseFormProps, UseFormReturn, FieldValues, Resolver, Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodSchema } from 'zod';
import toast from 'react-hot-toast';
import { useState, useCallback } from 'react';

export interface UseFormWithValidationOptions<TFormData extends FieldValues>
  extends Omit<UseFormProps<TFormData>, 'resolver'> {
  schema: ZodSchema<TFormData>;
  onSuccess?: (data: TFormData) => void | Promise<void>;
  onError?: (error: unknown) => void;
  successMessage?: string;
  errorMessage?: string;
  showToast?: boolean;
}

export interface UseFormWithValidationReturn<TFormData extends FieldValues>
  extends UseFormReturn<TFormData> {
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
}

/**
 * Custom hook combining react-hook-form with Zod validation and toast notifications
 *
 * @example
 * ```tsx
 * const { register, handleSubmit, formState, onSubmit } = useFormWithValidation({
 *   schema: loginSchema,
 *   onSuccess: async (data) => {
 *     await api.login(data);
 *   },
 *   successMessage: 'Giriş başarılı!',
 * });
 *
 * return (
 *   <form onSubmit={onSubmit}>
 *     <Input {...register('email')} error={formState.errors.email?.message} />
 *     <Button type="submit" isLoading={formState.isSubmitting}>Giriş</Button>
 *   </form>
 * );
 * ```
 */
export function useFormWithValidation<TFormData extends FieldValues>({
  schema,
  onSuccess,
  onError,
  successMessage,
  errorMessage = 'Form gönderilirken bir hata oluştu',
  showToast = true,
  ...formOptions
}: UseFormWithValidationOptions<TFormData>): UseFormWithValidationReturn<TFormData> {
  const form = useForm<TFormData>({
    ...formOptions,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any) as Resolver<TFormData>,
  });

  const onSubmit = form.handleSubmit(
    async (data) => {
      try {
        await onSuccess?.(data);

        if (showToast && successMessage) {
          toast.success(successMessage, {
            duration: 3000,
            position: 'top-right',
          });
        }
      } catch (error) {
        console.error('Form submission error:', error);

        if (showToast) {
          const message = error instanceof Error ? error.message : errorMessage;
          toast.error(message, {
            duration: 4000,
            position: 'top-right',
          });
        }

        onError?.(error);
      }
    },
    (errors) => {
      // Validation errors
      console.log('Validation errors:', errors);

      if (showToast) {
        const firstError = Object.values(errors)[0];
        const message = firstError?.message?.toString() || 'Lütfen formu kontrol edin';
        toast.error(message, {
          duration: 3000,
          position: 'top-right',
        });
      }
    }
  );

  return {
    ...form,
    onSubmit,
    isSubmitting: form.formState.isSubmitting,
  };
}

/**
 * Helper function to extract error messages from form state
 */
export function getFieldError(
  errors: Record<string, { message?: string }>,
  fieldName: string
): string | undefined {
  const error = errors[fieldName];
  return error?.message?.toString();
}

/**
 * Helper to check if a field has an error
 */
export function hasFieldError(errors: Record<string, unknown>, fieldName: string): boolean {
  return !!errors[fieldName];
}

/**
 * Helper to get field props for common input attributes
 */
export function getFieldProps<T extends FieldValues>(
  form: UseFormReturn<T>,
  name: Path<T>
) {
  return {
    ...form.register(name),
    error: getFieldError(form.formState.errors as Record<string, { message?: string }>, name),
    'aria-invalid': hasFieldError(form.formState.errors as Record<string, unknown>, name) || undefined,
  };
}

/**
 * Multi-step form state management hook
 *
 * @example
 * ```tsx
 * const multiStep = useMultiStepForm({
 *   totalSteps: 3,
 *   initialStep: 0,
 * });
 *
 * // In your render:
 * <FormStepper currentStep={multiStep.currentStep} steps={steps} />
 *
 * // Navigation:
 * <Button onClick={multiStep.nextStep} disabled={multiStep.isLastStep}>
 *   İleri
 * </Button>
 * ```
 */

export interface UseMultiStepFormOptions {
  totalSteps: number;
  initialStep?: number;
  onStepChange?: (step: number) => void;
}

export interface UseMultiStepFormReturn {
  currentStep: number;
  totalSteps: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  progress: number;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  reset: () => void;
}

export function useMultiStepForm({
  totalSteps,
  initialStep = 0,
  onStepChange,
}: UseMultiStepFormOptions): UseMultiStepFormReturn {
  const [currentStep, setCurrentStep] = useState(initialStep);

  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  const goToStep = useCallback(
    (step: number) => {
      if (step >= 0 && step < totalSteps) {
        setCurrentStep(step);
        onStepChange?.(step);
      }
    },
    [totalSteps, onStepChange]
  );

  const nextStep = useCallback(() => {
    if (!isLastStep) {
      const nextStepIndex = currentStep + 1;
      setCurrentStep(nextStepIndex);
      onStepChange?.(nextStepIndex);
    }
  }, [currentStep, isLastStep, onStepChange]);

  const prevStep = useCallback(() => {
    if (!isFirstStep) {
      const prevStepIndex = currentStep - 1;
      setCurrentStep(prevStepIndex);
      onStepChange?.(prevStepIndex);
    }
  }, [currentStep, isFirstStep, onStepChange]);

  const reset = useCallback(() => {
    setCurrentStep(initialStep);
    onStepChange?.(initialStep);
  }, [initialStep, onStepChange]);

  return {
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    progress,
    nextStep,
    prevStep,
    goToStep,
    reset,
  };
}
