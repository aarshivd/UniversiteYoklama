'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// SYSTEM SETTINGS PAGE
// System configuration for AlfaAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Clock, Bell, Wrench } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { safeStaggerVariants, safeStaggerItemVariants } from '@/utils/motion';

import GeneralSettings from './components/GeneralSettings';
import AttendanceSettings from './components/AttendanceSettings';
import NotificationSettings from './components/NotificationSettings';
import SystemMaintenancePanel from './components/SystemMaintenancePanel';

import { useSystemSettings } from './hooks/useSystemSettings';
import type { SettingsSection } from './types';

const SECTIONS = [
  { id: 'general' as const, label: 'Genel', icon: Settings, color: 'text-mtu-turquoise-400', bgColor: 'bg-mtu-turquoise-500/20' },
  { id: 'attendance' as const, label: 'Yoklama', icon: Clock, color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  { id: 'notifications' as const, label: 'Bildirimler', icon: Bell, color: 'text-purple-400', bgColor: 'bg-purple-500/20' },
  { id: 'maintenance' as const, label: 'Bakım', icon: Wrench, color: 'text-red-400', bgColor: 'bg-red-500/20' },
];

export default function SystemSettings() {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const { isLoading } = useSystemSettings();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const containerVariants = safeStaggerVariants(reducedMotion);
  const itemVariants = safeStaggerItemVariants(reducedMotion);

  // Show loading spinner while settings are being fetched
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'general': return <GeneralSettings />;
      case 'attendance': return <AttendanceSettings />;
      case 'notifications': return <NotificationSettings />;
      case 'maintenance': return <SystemMaintenancePanel />;
      default: return <GeneralSettings />;
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Settings className="w-7 h-7 text-mtu-turquoise-400" />
          Sistem Ayarları
        </h1>
        <p className="text-mtu-gray-400 mt-1">Üniversite yoklama sistemi yapılandırması</p>
      </motion.div>

      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <GlassCard variant="light" padding="md" className="lg:col-span-1">
          <nav className="space-y-1">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  aria-label={`${section.label} ayarları bölümüne git`}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                    isActive ? 'bg-white/10 text-white' : 'text-mtu-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${isActive ? section.bgColor : 'bg-white/5'}`}>
                    <Icon className={`w-4 h-4 ${isActive ? section.color : ''}`} />
                  </div>
                  <span className="font-medium">{section.label}</span>
                </button>
              );
            })}
          </nav>
        </GlassCard>

        {/* Content */}
        <div className="lg:col-span-3">
          {renderSection()}
        </div>
      </motion.div>
    </motion.div>
  );
}
