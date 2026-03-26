import { useState, useRef, useEffect } from 'react';
import type { KeyboardEvent, ClipboardEvent } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

// ============================================================================
// OTP INPUT COMPONENT
// ============================================================================
/**
 * 6-digit OTP input with auto-focus, paste support, and animations
 * Used for email verification and password reset flows
 */

interface OTPInputProps {
  /** Number of OTP digits (default: 6) */
  length?: number;
  /** Callback when all digits are entered */
  onComplete?: (otp: string) => void;
  /** Callback on value change */
  onChange?: (otp: string) => void;
  /** Error state */
  error?: boolean;
  /** Error message to display */
  errorMessage?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Auto-submit when complete */
  autoSubmit?: boolean;
  /** Loading state */
  isLoading?: boolean;
  /** Visual variant: light for auth pages, dark for dark backgrounds */
  variant?: 'light' | 'dark';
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
}: OTPInputProps) {
  const isLight = variant === 'light';
  const [otp, setOtp] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  /**
   * Handle input change for a single digit
   */
  const handleChange = (index: number, value: string) => {
  
    if (disabled || isLoading) return;

    // Only allow single digit
    const digit = value.slice(-1);

    // Only allow numbers
    if (digit && !/^\d$/.test(digit)) return;

    // Update OTP array
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    // Notify parent
    const otpString = newOtp.join('');
    onChange?.(otpString);

    // Auto-focus next input
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Check if complete
    if (otpString.length === length && !newOtp.includes('')) {
      if (autoSubmit) {
        onComplete?.(otpString);
      }
    }
  };

  /**
   * Handle backspace key
   */
  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
  
    if (disabled || isLoading) return;

    if (e.key === 'Backspace') {
      e.preventDefault();

      if (otp[index]) {
        // Clear current digit
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
        onChange?.(newOtp.join(''));
      } else if (index > 0) {
        // Move to previous input
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  /**
   * Handle paste event
   */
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

      // Focus last filled input or next empty
      const nextIndex = Math.min(digits.length, length - 1);
      inputRefs.current[nextIndex]?.focus();

      // Check if complete
      if (digits.length === length) {
        if (autoSubmit) {
          onComplete?.(digits);
        }
      }
    }
  };

  /**
   * Focus first input on mount
   */
  useEffect(() => {
  
    inputRefs.current[0]?.focus();
  }, []);

  return (
    <div className="w-full">
      {/* OTP Input Fields */}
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
                // Base styles
                'w-10 h-12 md:w-12 md:h-14',
                'text-center text-lg md:text-xl font-semibold',
                'rounded-lg',
                'transition-all duration-200',
                'outline-none',

                // Light variant
                isLight && [
                  'bg-white/70 border-2 border-mtu-navy-200/30',
                  'text-mtu-navy-800 placeholder-mtu-gray-400',
                  'focus:border-mtu-turquoise-500 focus:bg-white/90',
                  'focus:ring-2 focus:ring-mtu-turquoise-500/20',
                  'focus:scale-105',
                  otp[index] && 'bg-white/85 border-mtu-turquoise-500',
                  error && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
                ],

                // Dark variant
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

                // Disabled state
                (disabled || isLoading) && 'opacity-50 cursor-not-allowed'
              )}
              aria-label={`Digit ${index + 1}`}
            />
          </motion.div>
        ))}
      </div>

      {/* Error Message */}
      {error && errorMessage && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn('text-sm text-center mt-3', isLight ? 'text-red-600' : 'text-red-400')}
        >
          {errorMessage}
        </motion.p>
      )}

      {/* Loading Indicator */}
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
