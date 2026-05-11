import { useState, useRef, useEffect } from 'react';
import type { KeyboardEvent, ClipboardEvent } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';



interface OTPInputProps {

  length?: number;

  onComplete?: (otp: string) => void;

  onChange?: (otp: string) => void;

  error?: boolean;

  errorMessage?: string;

  disabled?: boolean;

  autoSubmit?: boolean;

  isLoading?: boolean;

  variant?: 'light' | 'dark';

  resetSignal?: number;
}

export function OTPInput({
  length = 6,
  onComplete,
  onChange,
  error = false,
  errorMessage,
  disabled = false,
  autoSubmit = true,
  isLoading = false,
  variant = 'light',
  resetSignal,
}: OTPInputProps) {
  const isLight = variant === 'light';
  const [otp, setOtp] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resetSignal === undefined) return;
    setOtp(Array(length).fill(''));
    onChange?.('');
    inputRefs.current[0]?.focus();
  }, [resetSignal, length, onChange]);

  
  const handleChange = (index: number, value: string) => {
  
    if (disabled || isLoading) return;

    const digit = value.slice(-1);

    if (digit && !/^\d$/.test(digit)) return;

    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    const otpString = newOtp.join('');
    onChange?.(otpString);

    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    if (otpString.length === length && !newOtp.includes('')) {
      if (autoSubmit) {
        onComplete?.(otpString);
      }
    }
  };

  
  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
  
    if (disabled || isLoading) return;

    if (e.key === 'Backspace') {
      e.preventDefault();

      if (otp[index]) {
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
        onChange?.(newOtp.join(''));
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
  
    if (disabled || isLoading) return;

    e.preventDefault();

    const pastedData = e.clipboardData.getData('text/plain').trim();
    const digits = pastedData.replace(/\D/g, '').slice(0, length);

    if (digits.length > 0) {
      const newOtp = Array(length).fill('');

      for (let i = 0; i < digits.length; i++) {
        newOtp[i] = digits[i];
      }

      setOtp(newOtp);
      onChange?.(newOtp.join(''));

      const nextIndex = Math.min(digits.length, length - 1);
      inputRefs.current[nextIndex]?.focus();

      if (digits.length === length) {
        if (autoSubmit) {
          onComplete?.(digits);
        }
      }
    }
  };

  
  useEffect(() => {
  
    inputRefs.current[0]?.focus();
  }, []);

  return (
    <div className="w-full">
      {}
      <div className="flex items-center justify-center gap-2 md:gap-3">
        {Array.from({ length }).map((_, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
          >
            <input
              ref={(el) => {
   inputRefs.current[index] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={otp[index]}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              disabled={disabled || isLoading}
              className={cn(
                'w-10 h-12 md:w-12 md:h-14',
                'text-center text-lg md:text-xl font-semibold',
                'rounded-lg',
                'transition-all duration-200',
                'outline-none',

                isLight && [
                  'bg-white/70 border-2 border-mtu-navy-200/30',
                  'text-mtu-navy-800 placeholder-mtu-gray-400',
                  'focus:border-mtu-turquoise-500 focus:bg-white/90',
                  'focus:ring-2 focus:ring-mtu-turquoise-500/20',
                  'focus:scale-105',
                  otp[index] && 'bg-white/85 border-mtu-turquoise-500',
                  error && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
                ],

                !isLight && [
                  'glass-card backdrop-blur-xl',
                  'bg-white/10 border-2 border-white/20',
                  'text-white placeholder-white/40',
                  'focus:border-mtu-turquoise-400 focus:bg-white/15',
                  'focus:ring-2 focus:ring-mtu-turquoise-400/30',
                  'focus:scale-105',
                  otp[index] && 'bg-white/20 border-mtu-turquoise-400',
                  error && 'border-red-400 focus:border-red-400 focus:ring-red-400/30',
                ],

                (disabled || isLoading) && 'opacity-50 cursor-not-allowed'
              )}
              aria-label={`Digit ${index + 1}`}
            />
          </motion.div>
        ))}
      </div>

      {}
      {error && errorMessage && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn('text-sm text-center mt-3', isLight ? 'text-red-600' : 'text-red-400')}
        >
          {errorMessage}
        </motion.p>
      )}

      {}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center gap-2 mt-3"
        >
          <div className={cn('w-4 h-4 rounded-full animate-pulse', isLight ? 'bg-mtu-turquoise-500' : 'bg-mtu-turquoise-400')} />
          <p className={cn('text-sm', isLight ? 'text-mtu-gray-500' : 'text-white/60')}>Doğrulanıyor...</p>
        </motion.div>
      )}
    </div>
  );
}

export default OTPInput;

