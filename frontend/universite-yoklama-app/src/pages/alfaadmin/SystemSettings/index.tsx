'use client';


import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Clock, Bell, Wrench, Layers } from 'lucide-react';
import { cn } from '@/utils/cn';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

import GeneralSettings from './components/GeneralSettings';
import AttendanceSettings from './components/AttendanceSettings';
import NotificationSettings from './components/NotificationSettings';
import SystemMaintenancePanel from './components/SystemMaintenancePanel';
import FeatureFlagsSettings from './components/FeatureFlagsSettings';

import { useSystemSettings } from './hooks/useSystemSettings';
import type { SettingsSection } from './types';

const SECTIONS = [
  {
    id: 'general' as const,
    label: 'Genel',
    icon: Settings,
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    activeBg: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30',
    description: 'Temel bilgiler',
  },
  {
    id: 'attendance' as const,
    label: 'Yoklama',
    icon: Clock,
    color: 'text-mtu-navy-600 dark:text-mtu-navy-300',
    bgColor: 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20',
    activeBg: 'bg-mtu-navy-50 dark:bg-mtu-navy-500/10 border-mtu-navy-200 dark:border-mtu-navy-500/30',
    description: 'Devamsızlık limitleri',
  },
  {
    id: 'notifications' as const,
    label: 'Bildirimler',
    icon: Bell,
    color: 'text-mtu-gold-600 dark:text-mtu-gold-400',
    bgColor: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20',
    activeBg: 'bg-mtu-gold-50 dark:bg-mtu-gold-500/10 border-mtu-gold-200 dark:border-mtu-gold-500/30',
    description: 'E-posta ayarları',
  },
  {
    id: 'maintenance' as const,
    label: 'Bakım',
    icon: Wrench,
    color: 'text-mtu-orange-600 dark:text-mtu-orange-400',
    bgColor: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
    activeBg: 'bg-mtu-orange-50 dark:bg-mtu-orange-500/10 border-mtu-orange-200 dark:border-mtu-orange-500/30',
    description: 'Sistem bakımı',
  },
  {
    id: 'features' as const,
    label: 'Özellikler',
    icon: Layers,
    color: 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
    bgColor: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    activeBg: 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30',
    description: 'Özellik bayrakları',
  },
];

export default function SystemSettings() {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const { isLoading } = useSystemSettings();

  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Ayarlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'general': return <GeneralSettings />;
      case 'attendance': return <AttendanceSettings />;
      case 'notifications': return <NotificationSettings />;
      case 'maintenance': return <SystemMaintenancePanel />;
      case 'features': return <FeatureFlagsSettings />;
      default: return <GeneralSettings />;
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {}
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <Settings className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
          </div>
          Sistem Ayarları
        </h1>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
          Üniversite yoklama sistemi yapılandırması
        </p>
      </motion.div>

      {}
      <motion.div variants={itemVariants} className="lg:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                aria-label={`${section.label} ayarları bölümüne git`}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all border whitespace-nowrap flex-shrink-0',
                  isActive
                    ? `${section.activeBg} shadow-sm`
                    : 'border-transparent bg-white/50 dark:bg-white/5 text-mtu-gray-500 dark:text-mtu-gray-400'
                )}
              >
                <div className={cn('p-1.5 rounded-lg', isActive ? section.bgColor : 'bg-mtu-gray-100 dark:bg-white/5')}>
                  <Icon className={cn('w-3.5 h-3.5', isActive ? section.color : 'text-mtu-gray-400')} />
                </div>
                <span className={cn('font-medium text-sm', isActive ? 'text-mtu-navy-900 dark:text-white' : '')}>
                  {section.label}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {}
        <GlassCard variant="light" padding="md" className="hidden lg:block lg:col-span-1">
          <nav className="space-y-1.5">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  aria-label={`${section.label} ayarları bölümüne git`}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 p-3 rounded-xl transition-all border',
                    isActive
                      ? `${section.activeBg} shadow-sm`
                      : 'border-transparent text-mtu-gray-500 dark:text-mtu-gray-400 hover:bg-mtu-gray-50 dark:hover:bg-white/5'
                  )}
                >
                  <div className={cn('p-2 rounded-lg', isActive ? section.bgColor : 'bg-mtu-gray-100 dark:bg-white/5')}>
                    <Icon className={cn('w-4 h-4', isActive ? section.color : 'text-mtu-gray-400')} />
                  </div>
                  <div className="text-left">
                    <span className={cn(
                      'font-medium text-sm block',
                      isActive ? 'text-mtu-navy-900 dark:text-white' : ''
                    )}>
                      {section.label}
                    </span>
                    <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500">{section.description}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </GlassCard>

        {}
        <div className="lg:col-span-3">
          {renderSection()}
        </div>
      </motion.div>
    </motion.div>
  );
}

