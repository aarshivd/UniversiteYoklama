'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check, X, ShieldCheck, ShieldAlert, Shield } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface PasswordStrengthProps {
  password: string;
  showRequirements?: boolean;
  showStrengthBar?: boolean;
  minLength?: number;
  className?: string;
}

interface Requirement {
  label: string;
  test: (password: string) => boolean;
}

const defaultRequirements: Requirement[] = [
  { label: 'En az 6 karakter', test: (p) => p.length >= 6 },
  { label: 'Bir büyük harf (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { label: 'Bir küçük harf (a-z)', test: (p) => /[a-z]/.test(p) },
  { label: 'Bir rakam (0-9)', test: (p) => /\d/.test(p) },
];

const strengthLevels = [
  { label: 'Çok Zayıf', color: 'bg-red-500', textColor: 'text-red-500', icon: ShieldAlert },
  { label: 'Zayıf', color: 'bg-orange-500', textColor: 'text-orange-500', icon: ShieldAlert },
  { label: 'Orta', color: 'bg-amber-500', textColor: 'text-amber-500', icon: Shield },
  { label: 'Güçlü', color: 'bg-emerald-500', textColor: 'text-emerald-500', icon: ShieldCheck },
  { label: 'Çok Güçlü', color: 'bg-mtu-turquoise-500', textColor: 'text-mtu-turquoise-500', icon: ShieldCheck },
];

export function PasswordStrength({
  password,
  showRequirements = true,
  showStrengthBar = true,
  minLength = 6,
  className,
}: PasswordStrengthProps) {
  const requirements = useMemo(() => {
    return defaultRequirements.map((req) => ({
      ...req,
      met: req.test(password),
    }));
  }, [password]);

  const strength = useMemo(() => {
    if (!password) return -1;

    let score = 0;

    // Basic requirements
    if (password.length >= minLength) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;

    // Bonus points
    if (password.length >= 10) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;

    // Normalize to 0-4 range
    return Math.min(Math.floor(score * 0.8), 4);
  }, [password, minLength]);

  const currentLevel = strength >= 0 ? strengthLevels[strength] : null;
  const StrengthIcon = currentLevel?.icon || Shield;

  if (!password) return null;

  return (
    <div className={cn('space-y-3', className)}>
      {/* Strength Bar */}
      {showStrengthBar && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StrengthIcon className={cn('w-4 h-4', currentLevel?.textColor)} />
              <span className={cn('text-sm font-medium', currentLevel?.textColor)}>
                {currentLevel?.label || 'Şifre girin'}
              </span>
            </div>
          </div>

          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((index) => (
              <motion.div
                key={index}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: index * 0.1 }}
                className={cn(
                  'h-2 flex-1 rounded-full transition-colors duration-300',
                  index <= strength
                    ? currentLevel?.color
                    : 'bg-mtu-gray-200 dark:bg-mtu-navy-700'
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* Requirements List */}
      {showRequirements && (
        <ul className="space-y-1.5">
          {requirements.map((req, index) => (
            <li key={index} className="flex items-center gap-2">
              {req.met ? (
                <div className="shrink-0 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              ) : (
                <div className="shrink-0 w-4 h-4 rounded-full bg-mtu-gray-300 dark:bg-mtu-navy-700 flex items-center justify-center">
                  <X className="w-3 h-3 text-mtu-gray-500" />
                </div>
              )}
              <span
                className={cn(
                  'text-xs',
                  req.met
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                )}
              >
                {req.label}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
