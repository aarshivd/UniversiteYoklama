'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { Check, X, ShieldCheck, ShieldAlert, Shield, Zap } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface PasswordRequirement {
  id: string;
  label: string;
  test: (password: string) => boolean;
  priority?: 'low' | 'medium' | 'high';
}

export interface PasswordStrengthProps {
  password: string;
  showRequirements?: boolean;
  showStrengthBar?: boolean;
  showScore?: boolean;
  requirements?: PasswordRequirement[];
  variant?: 'default' | 'glass' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
  className?: string;
}

const strengthLevels = [
  {
    label: 'Çok Zayıf',
    score: 0,
    color: 'bg-red-500',
    textColor: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950/20',
    icon: ShieldAlert,
    description: 'Şifreniz çok zayıf, kolayca kırılabilir.'
  },
  {
    label: 'Zayıf',
    score: 1,
    color: 'bg-orange-500',
    textColor: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-50 dark:bg-orange-950/20',
    icon: ShieldAlert,
    description: 'Şifreniz zayıf, daha güçlü hale getirin.'
  },
  {
    label: 'Orta',
    score: 2,
    color: 'bg-amber-500',
    textColor: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-950/20',
    icon: Shield,
    description: 'Şifreniz orta seviyede, iyileştirilebilir.'
  },
  {
    label: 'Güçlü',
    score: 3,
    color: 'bg-emerald-500',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/20',
    icon: ShieldCheck,
    description: 'Şifreniz güçlü, iyi iş çıkardınız!'
  },
  {
    label: 'Çok Güçlü',
    score: 4,
    color: 'bg-mtu-turquoise-500',
    textColor: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-950/20',
    icon: ShieldCheck,
    description: 'Şifreniz çok güçlü, mükemmel!'
  },
];

const defaultRequirements: PasswordRequirement[] = [
  { id: 'length', label: 'En az 8 karakter', test: (p) => p.length >= 8, priority: 'high' },
  { id: 'uppercase', label: 'Bir büyük harf (A-Z)', test: (p) => /[A-Z]/.test(p), priority: 'high' },
  { id: 'lowercase', label: 'Bir küçük harf (a-z)', test: (p) => /[a-z]/.test(p), priority: 'high' },
  { id: 'number', label: 'Bir rakam (0-9)', test: (p) => /\d/.test(p), priority: 'high' },
  { id: 'special', label: 'Özel karakter (!@#$%^&*)', test: (p) => /[!@#$%^&*(),.?":{}|<>]/.test(p), priority: 'medium' },
  { id: 'long', label: '12+ karakter', test: (p) => p.length >= 12, priority: 'low' },
];

const strengthContainerVariants = cva(
  'rounded-xl transition-all duration-300',
  {
    variants: {
      variant: {
        default: 'bg-white dark:bg-mtu-navy-900 border border-mtu-gray-200 dark:border-mtu-navy-700',
        glass: 'backdrop-blur-lg bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10',
        minimal: 'bg-transparent',
      },
      size: {
        sm: 'p-3 space-y-2',
        md: 'p-4 space-y-3',
        lg: 'p-6 space-y-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export function PasswordStrength({
  password,
  showRequirements = true,
  showStrengthBar = true,
  showScore = true,
  requirements = defaultRequirements,
  variant = 'default',
  size = 'md',
  animate = true,
  className,
}: PasswordStrengthProps) {
  const isGlass = variant === 'glass' || variant === 'minimal';

  const passwordAnalysis = useMemo(() => {
    if (!password) return null;

    // Check requirements
    const checkedRequirements = requirements.map((req) => ({
      ...req,
      met: req.test(password),
    }));

    // Calculate strength score
    let score = 0;
    const metCount = checkedRequirements.filter(r => r.met).length;
    const highPriorityMet = checkedRequirements.filter(r => r.priority === 'high' && r.met).length;
    const mediumPriorityMet = checkedRequirements.filter(r => r.priority === 'medium' && r.met).length;

    // Base score from met requirements
    score += metCount;

    // Bonus for high priority requirements
    score += highPriorityMet * 0.5;

    // Bonus for medium priority requirements
    score += mediumPriorityMet * 0.25;

    // Length bonus
    if (password.length >= 12) score += 1;
    else if (password.length >= 10) score += 0.5;

    // Normalize to 0-4 range
    const normalizedScore = Math.min(Math.max(Math.floor(score), 0), 4);

    return {
      requirements: checkedRequirements,
      strength: normalizedScore,
      level: strengthLevels[normalizedScore] || strengthLevels[0],
      metCount,
      totalCount: requirements.length,
      percentage: (metCount / requirements.length) * 100,
    };
  }, [password, requirements]);

  if (!password) return null;

  const analysis = passwordAnalysis;
  if (!analysis) return null;

  const currentLevel = analysis.level!;
  const StrengthIcon = currentLevel.icon;

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className={cn(strengthContainerVariants({ variant, size }), className)}
    >
      {/* Strength Header */}
      <div className="flex items-center justify-between">
        <motion.div
          className="flex items-center gap-3"
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <motion.div
            className={cn(
              'p-2 rounded-lg',
              isGlass ? 'bg-white/20' : currentLevel.bgColor
            )}
            whileHover={{ scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
          >
            <StrengthIcon className={cn('w-5 h-5', currentLevel.textColor)} />
          </motion.div>

          <div>
            <div className={cn('font-semibold', currentLevel.textColor)}>
              {currentLevel.label}
            </div>
            {showScore && (
              <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                Skor: {analysis.strength + 1}/5
              </div>
            )}
          </div>
        </motion.div>

        {/* Progress percentage */}
        <motion.div
          className="text-right"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className={cn('text-2xl font-bold', currentLevel.textColor)}>
            {Math.round(analysis.percentage)}%
          </div>
          <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
            {analysis.metCount}/{analysis.totalCount} şart
          </div>
        </motion.div>
      </div>

      {/* Strength Bar */}
      {showStrengthBar && (
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((index) => (
              <motion.div
                key={index}
                className="flex-1 relative"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  delay: index * 0.1 + 0.4,
                  type: 'spring',
                  stiffness: 300,
                  damping: 20
                }}
              >
                <div className={cn(
                  'h-3 rounded-full transition-all duration-500',
                  index <= analysis.strength
                    ? currentLevel.color
                    : 'bg-mtu-gray-200 dark:bg-mtu-navy-700'
                )} />

                {/* Animated shine effect */}
                {index <= analysis.strength && (
                  <motion.div
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{
                      delay: index * 0.1 + 0.6,
                      duration: 0.8,
                      ease: 'easeOut'
                    }}
                  />
                )}
              </motion.div>
            ))}
          </div>

          {/* Description */}
          <motion.p
            className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            {currentLevel.description}
          </motion.p>
        </motion.div>
      )}

      {/* Requirements List */}
      {showRequirements && (
        <motion.div
          className="space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <div className="text-sm font-medium text-mtu-gray-700 dark:text-mtu-gray-200 mb-3">
            Şifre Gereksinimleri
          </div>

          <div className="grid gap-2">
            {analysis.requirements.map((req, index) => (
              <motion.div
                key={req.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{
                  delay: index * 0.1 + 0.6,
                  type: 'spring',
                  stiffness: 300,
                  damping: 20
                }}
                className={cn(
                  'flex items-center gap-3 p-2 rounded-lg transition-all duration-200',
                  req.met
                    ? isGlass
                      ? 'bg-emerald-500/10 border border-emerald-500/20'
                      : 'bg-emerald-50 dark:bg-emerald-950/20'
                    : 'bg-transparent'
                )}
              >
                <motion.div
                  className={cn(
                    'shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300',
                    req.met
                      ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30'
                      : 'bg-mtu-gray-300 dark:bg-mtu-navy-600'
                  )}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <AnimatePresence mode="wait">
                    {req.met ? (
                      <motion.div
                        key="check"
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0, rotate: 180 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <Check className="w-3 h-3 text-white" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="x"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <X className="w-3 h-3 text-mtu-gray-500" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                <span
                  className={cn(
                    'text-sm flex-1 transition-colors duration-200',
                    req.met
                      ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                      : 'text-mtu-gray-600 dark:text-mtu-gray-400',
                    req.priority === 'high' && !req.met && 'text-orange-600 dark:text-orange-400',
                    req.priority === 'medium' && !req.met && 'text-amber-600 dark:text-amber-400'
                  )}
                >
                  {req.label}
                  {req.priority === 'high' && !req.met && (
                    <span className="ml-1 text-xs">(Önemli)</span>
                  )}
                </span>

                {/* Priority indicator */}
                {req.priority === 'high' && (
                  <motion.div
                    className="shrink-0"
                    whileHover={{ scale: 1.1 }}
                  >
                    <Zap className="w-4 h-4 text-orange-500" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Progress summary */}
          <motion.div
            className="flex items-center justify-between pt-3 border-t border-mtu-gray-200 dark:border-mtu-navy-700"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 }}
          >
            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
              İlerleme
            </span>
            <div className="flex items-center gap-2">
              <div className="w-16 h-1.5 bg-mtu-gray-200 dark:bg-mtu-navy-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-600 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${analysis.percentage}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </div>
              <span className="text-xs font-medium text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                {analysis.metCount}/{analysis.totalCount}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}

// Quick preview component for password input
export interface PasswordPreviewProps {
  password: string;
  showStrength?: boolean;
  className?: string;
}

export function PasswordPreview({ password, showStrength = true, className }: PasswordPreviewProps) {
  const strength = useMemo(() => {
    if (!password) return -1;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
    return Math.min(score, 4);
  }, [password]);

  if (!password) return null;

  return (
    <motion.div
      className={cn('flex items-center gap-2', className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
    >
      <div className="flex gap-0.5">
        {[0, 1, 2, 3, 4].map((index) => (
          <motion.div
            key={index}
            className={cn(
              'w-1 h-4 rounded-full transition-colors duration-300',
              index <= strength
                ? strengthLevels[strength]?.color || 'bg-gray-300'
                : 'bg-gray-200 dark:bg-gray-700'
            )}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: index * 0.05 }}
          />
        ))}
      </div>
      {showStrength && (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {strengthLevels[strength]?.label || 'Çok Zayıf'}
        </span>
      )}
    </motion.div>
  );
}