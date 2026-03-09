'use client';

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
  accentGradient: string;
  iconBg: string;
  glowColor: string;
  checkColor: string;
  btnBg: string;
}

const PRIMARY_OPTIONS: Record<string, InterfaceOption> = {
  [USER_ROLES.ADMIN]: {
    label: 'Bölüm Danışmanı',
    icon: Briefcase,
    features: ['Öğrenci yönetimi', 'Öğretmen yönetimi', 'Ders yönetimi', 'Program planlama'],
    accentGradient: 'from-mtu-navy-400 to-mtu-navy-600',
    iconBg: 'bg-mtu-navy-500/20',
    glowColor: 'rgba(38, 47, 89, 0.4)',
    checkColor: 'bg-mtu-navy-500/20 text-mtu-navy-300',
    btnBg: 'bg-mtu-navy-500/15 group-hover:bg-mtu-navy-500/25',
  },
  [USER_ROLES.SUPER_ADMIN]: {
    label: 'Dekan',
    icon: Shield,
    features: ['Fakülte genel bakış', 'Bölüm yönetimi', 'Kullanıcı atamaları', 'Fakülte raporları'],
    accentGradient: 'from-amber-400 to-amber-600',
    iconBg: 'bg-amber-500/20',
    glowColor: 'rgba(245, 158, 11, 0.4)',
    checkColor: 'bg-amber-500/20 text-amber-300',
    btnBg: 'bg-amber-500/15 group-hover:bg-amber-500/25',
  },
  [USER_ROLES.ALFA_ADMIN]: {
    label: 'Rektör',
    icon: Crown,
    features: ['Üniversite genel bakış', 'Fakülte yönetimi', 'Global raporlar', 'Sistem ayarları'],
    accentGradient: 'from-rose-400 to-rose-600',
    iconBg: 'bg-rose-500/20',
    glowColor: 'rgba(244, 63, 94, 0.4)',
    checkColor: 'bg-rose-500/20 text-rose-300',
    btnBg: 'bg-rose-500/15 group-hover:bg-rose-500/25',
  },
};

const TEACHER_OPTION: InterfaceOption = {
  label: 'Öğretim Görevlisi',
  icon: GraduationCap,
  features: ['Ders yönetimi', 'Oturum başlatma', 'Yoklama takibi', 'Öğrenci raporları'],
  accentGradient: 'from-mtu-turquoise-400 to-mtu-turquoise-600',
  iconBg: 'bg-mtu-turquoise-500/20',
  glowColor: 'rgba(18, 167, 205, 0.4)',
  checkColor: 'bg-mtu-turquoise-500/20 text-mtu-turquoise-300',
  btnBg: 'bg-mtu-turquoise-500/15 group-hover:bg-mtu-turquoise-500/25',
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
}

function InterfaceCard({ option, onClick, delay, isPreferred }: InterfaceCardProps) {
  const Icon = option.icon;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.03, y: -4 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`
        relative overflow-hidden text-left group cursor-pointer
        bg-white/[0.10] backdrop-blur-xl border rounded-2xl
        p-6 md:p-8 transition-all duration-300
        ${isPreferred
          ? 'border-mtu-turquoise-400/50 shadow-[0_0_24px_rgba(18,167,205,0.2)]'
          : 'border-white/[0.12] hover:border-white/25'
        }
        hover:shadow-[0_12px_40px_${option.glowColor}]
      `}
      style={{
        boxShadow: isPreferred ? `0 0 24px ${option.glowColor}` : undefined,
      }}
    >
      {/* Preferred badge */}
      {isPreferred && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute -top-0 right-4 px-3 py-1 rounded-b-lg bg-mtu-turquoise-500 text-white text-xs font-semibold shadow-lg shadow-mtu-turquoise-500/30"
        >
          Son tercih
        </motion.div>
      )}

      {/* Gradient accent top */}
      <div className={`absolute inset-x-0 top-0 h-2 bg-gradient-to-r ${option.accentGradient}`} />

      {/* Icon */}
      <div className={`w-14 h-14 rounded-2xl ${option.iconBg} backdrop-blur-sm flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}>
        <Icon className="w-7 h-7 text-white" />
      </div>

      {/* Title */}
      <h3 className="text-2xl font-bold text-white mb-1.5">
        {option.label}
      </h3>
      <p className="text-sm text-white/60 mb-6">
        Arayüzüne geç
      </p>

      {/* Features */}
      <div className="space-y-3 mb-6">
        {option.features.map((feature) => (
          <div key={feature} className="flex items-center gap-3">
            <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${option.checkColor.split(' ')[0]}`}>
              <Check className={`w-3 h-3 ${option.checkColor.split(' ')[1]}`} />
            </div>
            <span className="text-sm text-white/80">{feature}</span>
          </div>
        ))}
      </div>

      {/* Action button */}
      <div className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl ${option.btnBg} transition-all duration-300`}>
        <span className="text-sm font-semibold text-white/80 group-hover:text-white transition-colors">Seç ve devam et</span>
        <ArrowRight className="w-4 h-4 text-white/60 group-hover:text-white group-hover:translate-x-1.5 transition-all" />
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
}

function ToggleSwitch({ checked, onChange }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 group cursor-pointer"
    >
      {/* Track */}
      <motion.div
        className={`
          relative w-12 h-7 rounded-full border transition-colors duration-300
          ${checked
            ? 'bg-mtu-turquoise-500/80 border-mtu-turquoise-400/50'
            : 'bg-white/10 border-white/20 group-hover:border-white/30'
          }
        `}
      >
        {/* Knob */}
        <motion.div
          className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md"
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </motion.div>

      {/* Label */}
      <div className="flex flex-col items-start">
        <span className="text-sm text-white/70 font-medium">
          Seçimimi hatırla
        </span>
        <span className="text-xs text-white/40">
          Bir sonraki girişte otomatik geç
        </span>
      </div>
    </button>
  );
}

// ============================================================================
// SELECT INTERFACE PAGE
// ============================================================================

export default function SelectInterfacePage() {
  const navigate = useNavigate();
  const { user, setActiveInterface, logout } = useAuth();

  const savedAutoInterface = localStorage.getItem(AUTO_INTERFACE_KEY) as 'primary' | 'teacher' | null;
  const [autoSwitch, setAutoSwitch] = useState(savedAutoInterface !== null);

  if (!user) return null;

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
    if (!checked) {
      localStorage.removeItem(AUTO_INTERFACE_KEY);
    }
  };

  return (
    <div className="min-h-screen bg-auth-gradient relative overflow-x-hidden overflow-y-auto">
      {/* Content */}
      <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-3xl">
          {/* Logo & Header */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-10"
          >
            <div className="relative mx-auto w-28 h-28 md:w-32 md:h-32 mb-5">
              <div className="absolute inset-0 bg-mtu-turquoise-500/10 rounded-full blur-2xl scale-150" />
              <img
                src={mtuLogo}
                alt={APP_CONFIG.UNIVERSITY_NAME}
                className="relative w-full h-full object-contain drop-shadow-2xl"
              />
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
              Hoş Geldiniz, {user.firstName}
            </h1>
            <p className="text-white/60 text-base">
              Hangi arayüzü kullanmak istiyorsunuz?
            </p>
          </motion.div>

          {/* Interface Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InterfaceCard
              option={primaryOption}
              onClick={() => handleSelect('primary')}
              delay={0.3}
              isPreferred={savedAutoInterface === 'primary'}
            />
            <InterfaceCard
              option={TEACHER_OPTION}
              onClick={() => handleSelect('teacher')}
              delay={0.4}
              isPreferred={savedAutoInterface === 'teacher'}
            />
          </div>

          {/* Auto-switch toggle + Logout */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-between mt-8 px-2"
          >
            <ToggleSwitch checked={autoSwitch} onChange={handleToggle} />
            <button
              type="button"
              onClick={() => { logout(); navigate('/login', { replace: true }); }}
              className="flex items-center gap-2 text-white/40 hover:text-red-400 transition-colors text-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıkış Yap</span>
            </button>
          </motion.div>

          {/* Footer hint */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-center text-white/45 text-xs mt-3"
          >
            Başka bir arayüze geçtiğinizde bu tercih sıfırlanır
          </motion.p>
        </div>
      </div>
    </div>
  );
}
