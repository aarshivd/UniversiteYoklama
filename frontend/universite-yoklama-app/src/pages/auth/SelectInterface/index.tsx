'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  GraduationCap,
  Shield,
  Crown,
  Check,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
import { USER_ROLES, APP_CONFIG } from '@/utils/constants';

import mtuLogo from '@/assets/images/mtu-logo.png';

// ============================================================================
// TYPES & CONFIG
// ============================================================================

interface InterfaceOption {
  label: string;
  icon: LucideIcon;
  features: string[];
  accentFrom: string;
  accentVia: string;
  iconBg: string;
  checkColor: string;
  btnGradient: string;
  glowColor: string;
}

interface InterfaceOptionStyle {
  icon: LucideIcon;
  accentFrom: string;
  accentVia: string;
  iconBg: string;
  checkColor: string;
  btnGradient: string;
  glowColor: string;
}

const PRIMARY_OPTION_STYLES: Record<string, InterfaceOptionStyle> = {
  [USER_ROLES.ADMIN]: {
    icon: Briefcase,
    accentFrom: 'from-mtu-navy-400',
    accentVia: 'via-mtu-gold-400',
    iconBg: 'bg-gradient-to-br from-mtu-navy-400 to-mtu-navy-700',
    checkColor: 'bg-mtu-navy-100 text-mtu-navy-600',
    btnGradient: 'from-mtu-navy-500 to-mtu-navy-700',
    glowColor: 'rgba(38, 47, 89, 0.15)',
  },
  [USER_ROLES.SUPER_ADMIN]: {
    icon: Shield,
    accentFrom: 'from-amber-400',
    accentVia: 'via-mtu-gold-400',
    iconBg: 'bg-gradient-to-br from-amber-400 to-amber-700',
    checkColor: 'bg-amber-100 text-amber-600',
    btnGradient: 'from-amber-500 to-amber-600',
    glowColor: 'rgba(245, 158, 11, 0.15)',
  },
  [USER_ROLES.ALFA_ADMIN]: {
    icon: Crown,
    accentFrom: 'from-rose-400',
    accentVia: 'via-mtu-orange-400',
    iconBg: 'bg-gradient-to-br from-rose-400 to-rose-700',
    checkColor: 'bg-rose-100 text-rose-600',
    btnGradient: 'from-rose-500 to-rose-600',
    glowColor: 'rgba(244, 63, 94, 0.15)',
  },
};

const TEACHER_OPTION_STYLE: InterfaceOptionStyle = {
  icon: GraduationCap,
  accentFrom: 'from-mtu-turquoise-400',
  accentVia: 'via-mtu-gold-400',
  iconBg: 'bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-700',
  checkColor: 'bg-mtu-turquoise-100 text-mtu-turquoise-600',
  btnGradient: 'from-mtu-turquoise-500 to-mtu-turquoise-600',
  glowColor: 'rgba(18, 167, 205, 0.15)',
};

// ============================================================================
// STORAGE KEY
// ============================================================================

const AUTO_INTERFACE_KEY = 'mtu_auto_interface';

// ============================================================================
// INTERFACE CARD
// ============================================================================

interface InterfaceCardProps {
  option: InterfaceOption;
  onClick: () => void;
  delay: number;
  isPreferred: boolean;
  preferredLabel: string;
  switchToLabel: string;
  selectLabel: string;
}

function InterfaceCard({ option, onClick, delay, isPreferred, preferredLabel, switchToLabel, selectLabel }: InterfaceCardProps) {
  const Icon = option.icon;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.02, y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`
        relative overflow-hidden text-left group cursor-pointer
        glass-auth p-6 md:p-7 transition-all duration-300
        ${isPreferred ? 'ring-2 ring-mtu-turquoise-400/50' : ''}
      `}
      style={{
        boxShadow: isPreferred ? `0 8px 32px ${option.glowColor}` : undefined,
      }}
    >
      {/* Preferred badge - label passed from parent */}
      {isPreferred && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute top-0 right-4 px-3 py-1 rounded-b-lg bg-mtu-turquoise-500 text-white text-xs font-semibold shadow-lg shadow-mtu-turquoise-500/20"
        >
          {preferredLabel}
        </motion.div>
      )}

      {/* Accent line — login style */}
      <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${option.accentFrom} ${option.accentVia} to-mtu-turquoise-400`} />

      {/* Icon */}
      <div className={`w-12 h-12 rounded-xl ${option.iconBg} shadow-md flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
        <Icon className="w-6 h-6 text-white" />
      </div>

      {/* Title */}
      <h3 className="text-xl font-bold text-mtu-navy-800 mb-1">
        {option.label}
      </h3>
      <p className="text-xs text-mtu-turquoise-600 tracking-wider uppercase font-semibold mb-5">
        {switchToLabel}
      </p>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-mtu-turquoise-400/20 to-transparent mb-4" />

      {/* Features */}
      <div className="space-y-2.5 mb-5">
        {option.features.map((feature) => (
          <div key={feature} className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${option.checkColor.split(' ')[0]}`}>
              <Check className={`w-2.5 h-2.5 ${option.checkColor.split(' ')[1]}`} />
            </div>
            <span className="text-sm text-mtu-navy-600">{feature}</span>
          </div>
        ))}
      </div>

      {/* Action button */}
      <div className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r ${option.btnGradient} shadow-md transition-all duration-300 group-hover:shadow-lg group-hover:brightness-105`}>
        <span className="text-sm font-semibold text-white">{selectLabel}</span>
        <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-1 transition-transform" />
      </div>
    </motion.button>
  );
}

// ============================================================================
// TOGGLE SWITCH
// ============================================================================

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  rememberLabel: string;
  autoSwitchDesc: string;
}

function ToggleSwitch({ checked, onChange, rememberLabel, autoSwitchDesc }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 group cursor-pointer"
    >
      <motion.div
        className={`
          relative w-11 h-6 rounded-full border transition-colors duration-300
          ${checked
            ? 'bg-mtu-turquoise-500 border-mtu-turquoise-400'
            : 'bg-mtu-navy-100 border-mtu-navy-200 group-hover:border-mtu-navy-300'
          }
        `}
      >
        <motion.div
          className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow"
          animate={{ x: checked ? 18 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </motion.div>
      <div className="flex flex-col items-start">
        <span className="text-sm text-mtu-navy-700 font-medium">{rememberLabel}</span>
        <span className="text-xs text-mtu-navy-400">{autoSwitchDesc}</span>
      </div>
    </button>
  );
}

// ============================================================================
// SELECT INTERFACE PAGE
// ============================================================================

export default function SelectInterfacePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { user, setActiveInterface, logout } = useAuth();

  const savedAutoInterface = localStorage.getItem(AUTO_INTERFACE_KEY) as 'primary' | 'teacher' | null;
  const [autoSwitch, setAutoSwitch] = useState(savedAutoInterface !== null);

  if (!user) return null;

  // Build translated options inside component so t() is available
  const PRIMARY_OPTIONS: Record<string, InterfaceOption> = {
    [USER_ROLES.ADMIN]: {
      ...PRIMARY_OPTION_STYLES[USER_ROLES.ADMIN]!,
      label: t('roles.Admin'),
      features: [t('selectInterface.adminFeature1'), t('selectInterface.adminFeature2'), t('selectInterface.adminFeature3'), t('selectInterface.adminFeature4')],
    },
    [USER_ROLES.SUPER_ADMIN]: {
      ...PRIMARY_OPTION_STYLES[USER_ROLES.SUPER_ADMIN]!,
      label: t('roles.SuperAdmin'),
      features: [t('selectInterface.superAdminFeature1'), t('selectInterface.superAdminFeature2'), t('selectInterface.superAdminFeature3'), t('selectInterface.superAdminFeature4')],
    },
    [USER_ROLES.ALFA_ADMIN]: {
      ...PRIMARY_OPTION_STYLES[USER_ROLES.ALFA_ADMIN]!,
      label: t('roles.AlfaAdmin'),
      features: [t('selectInterface.alfaAdminFeature1'), t('selectInterface.alfaAdminFeature2'), t('selectInterface.alfaAdminFeature3'), t('selectInterface.alfaAdminFeature4')],
    },
  };

  const TEACHER_OPTION: InterfaceOption = {
    ...TEACHER_OPTION_STYLE,
    label: t('roles.Teacher'),
    features: [t('selectInterface.teacherFeature1'), t('selectInterface.teacherFeature2'), t('selectInterface.teacherFeature3'), t('selectInterface.teacherFeature4')],
  };

  const primaryOption = PRIMARY_OPTIONS[user.userType];
  if (!primaryOption) {
    navigate(getDashboardPath(user.userType), { replace: true });
    return null;
  }

  const handleSelect = (mode: 'primary' | 'teacher') => {
    if (autoSwitch) {
      localStorage.setItem(AUTO_INTERFACE_KEY, mode);
    } else {
      localStorage.removeItem(AUTO_INTERFACE_KEY);
    }
    setActiveInterface(mode);
    if (mode === 'teacher') {
      navigate('/teacher/dashboard', { replace: true });
    } else {
      navigate(getDashboardPath(user.userType), { replace: true });
    }
  };

  const handleToggle = (checked: boolean) => {
    setAutoSwitch(checked);
    if (!checked) localStorage.removeItem(AUTO_INTERFACE_KEY);
  };

  return (
    <div className="min-h-screen bg-auth-gradient relative overflow-x-hidden overflow-y-auto">
      {/* Decorative orbs — same as AuthLayout */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-mtu-turquoise-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-mtu-navy-300/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-mtu-gold-200/10 rounded-full blur-3xl pointer-events-none" />

      {/* Content */}
      <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-3xl">

          {/* Logo & Header */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="text-center mb-8"
          >
            <div className="relative mx-auto w-28 h-28 md:w-32 md:h-32 mb-4">
              <div className="absolute inset-0 bg-mtu-turquoise-500/8 rounded-full blur-xl pointer-events-none" />
              <img
                src={mtuLogo}
                alt={APP_CONFIG.UNIVERSITY_NAME}
                className="relative w-full h-full object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-mtu-navy-800 mb-1">
              {t('dashboard.welcome')}, {user.firstName}
            </h1>
            <p className="text-mtu-turquoise-600 text-xs tracking-[0.3em] uppercase font-semibold">
              {t('selectInterface.title')}
            </p>
          </motion.div>

          {/* Interface Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InterfaceCard
              option={primaryOption}
              onClick={() => handleSelect('primary')}
              delay={0.2}
              isPreferred={savedAutoInterface === 'primary'}
              preferredLabel={t('selectInterface.lastPreferred')}
              switchToLabel={t('selectInterface.switchTo')}
              selectLabel={t('selectInterface.selectAndContinue')}
            />
            <InterfaceCard
              option={TEACHER_OPTION}
              onClick={() => handleSelect('teacher')}
              delay={0.3}
              isPreferred={savedAutoInterface === 'teacher'}
              preferredLabel={t('selectInterface.lastPreferred')}
              switchToLabel={t('selectInterface.switchTo')}
              selectLabel={t('selectInterface.selectAndContinue')}
            />
          </div>

          {/* Bottom bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="glass-auth rounded-2xl px-6 py-4 mt-5 flex items-center justify-between"
          >
            <ToggleSwitch
              checked={autoSwitch}
              onChange={handleToggle}
              rememberLabel={t('selectInterface.rememberChoice')}
              autoSwitchDesc={t('selectInterface.autoSwitchDesc')}
            />
            <button
              type="button"
              onClick={() => { logout(); navigate('/login', { replace: true }); }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 border border-red-200 text-red-500 hover:bg-red-100 hover:border-red-300 transition-all text-sm font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('auth.logout')}</span>
            </button>
          </motion.div>

          {/* Footer hint */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center text-mtu-navy-400/60 text-xs mt-3"
          >
            {t('selectInterface.switchHint')}
          </motion.p>
        </div>
      </div>
    </div>
  );
}
