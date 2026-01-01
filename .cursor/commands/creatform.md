# Create Form Component

Generate a form component with React 19 Actions and Zod validation.

## Template
```tsx
'use client';

import { useActionState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';

const schema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi girin'),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalı'),
});

type FormData = z.infer<typeof schema>;

interface FormState {
  error: string | null;
  success: boolean;
}

async function submitAction(
  prevState: FormState, 
  formData: FormData
): Promise<FormState> {
  try {
    // API call here
    return { error: null, success: true };
  } catch (error) {
    return { error: 'Bir hata oluştu', success: false };
  }
}

export function LoginForm() {
  const { t } = useTranslation('auth');
  const [state, formAction, isPending] = useActionState(
    submitAction, 
    { error: null, success: false }
  );
  
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          {t('email')}
        </label>
        <input
          {...register('email')}
          type="email"
          id="email"
          className="mt-1 block w-full rounded-lg border-gray-300"
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <p id="email-error" className="mt-1 text-sm text-red-500">
            {errors.email.message}
          </p>
        )}
      </div>
      
      <button 
        type="submit" 
        disabled={isPending}
        className="w-full bg-navy-600 text-white py-2 rounded-lg hover:bg-navy-700 disabled:opacity-50"
      >
        {isPending ? t('submitting') : t('submit')}
      </button>
      
      {state.error && (
        <p role="alert" className="text-red-500">{state.error}</p>
      )}
    </form>
  );
}
```