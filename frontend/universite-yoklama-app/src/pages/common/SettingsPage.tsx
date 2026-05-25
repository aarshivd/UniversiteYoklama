import { getNow } from '@/utils/timeUtils';
import { useTranslation } from '@/hooks/useTranslation';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Settings, Bell, Moon, Sun, Globe, Lock, Smartphone, LogOut, ShieldCheck, Download, ChevronRight } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { LANGUAGES, type Language } from '@/i18n';

import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ConfirmModal } from '@/components/organisms/Modal';
import { ChangePasswordModal } from '@/components/organisms/ChangePasswordModal';
import { usersApi } from '@/services/api/usersApi';
import { cn } from '@/utils/cn';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

interface SettingSectionProps {
  title: string;
  description?: string;
  icon: React.ReactNode;
  iconColor: 'navy' | 'turquoise' | 'orange' | 'danger';
  children: React.ReactNode;
}

function SettingSection({ title, description, icon, iconColor, children }: SettingSectionProps) {
  return (
    <GlassCard variant="light" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div
          className={cn(
            'p-2 rounded-xl border shadow-sm',
            iconColor === 'navy' && 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border-mtu-navy-200/50 dark:border-mtu-navy-500/20',
            iconColor === 'turquoise' && 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20',
            iconColor === 'orange' && 'bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20',
            iconColor === 'danger' && 'bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20'
          )}
        >
          {icon}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">{title}</h3>
          {description && (
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{description}</p>
          )}
        </div>
      </div>
      <div className="space-y-1">{children}</div>
    </GlassCard>
  );
}

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  description?: string;
  action: React.ReactNode;
}

function SettingRow({ icon, label, description, action }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 sm:gap-4 py-3 border-b border-mtu-navy-100/50 dark:border-white/10 last:border-0">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-gradient-to-br from-mtu-navy-100/50 to-mtu-navy-50/30 dark:from-mtu-navy-500/10 dark:to-mtu-navy-400/5 border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{label}</p>
          {description && (
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 truncate">{description}</p>
          )}
        </div>
      </div>
      <div className="shrink-0">
        {action}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t, language, setLanguage } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [downloadingData, setDownloadingData] = useState(false);

  const isStudent = user?.userType === 'Student';

  const handleLogout = () => {
    logout();
    setShowLogoutConfirm(false);
  };

  const handleDownloadData = async (format: 'json' | 'pdf' = 'json') => {
    setDownloadingData(true);
    try {
      const blob = await usersApi.downloadMyData(format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kisisel-veri-${getNow().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
    } finally {
      setDownloadingData(false);
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto space-y-6"
    >
      {}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20 shadow-sm">
            <Settings className="w-7 h-7 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white truncate">{t('settings.title')}</h1>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-1 truncate">
              {t('settings.subtitle')}
            </p>
          </div>
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <SettingSection
          title={t('settings.appearance')}
          description={t('settings.appearanceDesc')}
          icon={<Sun className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />}
          iconColor="navy"
        >
          <SettingRow
            icon={theme === 'dark' ? <Moon className="h-5 w-5 text-mtu-navy-600 dark:text-mtu-navy-400" /> : <Sun className="h-5 w-5 text-mtu-navy-600 dark:text-mtu-navy-400" />}
            label={t('settings.theme')}
            description={t('settings.themeDesc')}
            action={
              <div className="flex items-center gap-1 p-0.5 rounded-xl bg-mtu-gray-100 dark:bg-mtu-navy-700/50 border border-mtu-gray-200 dark:border-white/10">
                <Button
                  variant={theme === 'light' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    theme === 'light' && 'shadow-sm'
                  )}
                  aria-label={t('settings.lightTheme')}
                  aria-pressed={theme === 'light'}
                >
                  <Sun className="h-4 w-4" />
                </Button>
                <Button
                  variant={theme === 'dark' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => theme === 'light' && toggleTheme()}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    theme === 'dark' && 'shadow-sm'
                  )}
                  aria-label={t('settings.darkTheme')}
                  aria-pressed={theme === 'dark'}
                >
                  <Moon className="h-4 w-4" />
                </Button>
              </div>
            }
          />
          <SettingRow
            icon={<Globe className="h-5 w-5 text-mtu-navy-600 dark:text-mtu-navy-400" />}
            label={t('settings.language')}
            description={t('settings.languageDesc')}
            action={
              <Select
                value={language}
                onChange={(val) => setLanguage(val as Language)}
                options={(Object.keys(LANGUAGES) as Language[]).map((lang) => ({
                  value: lang,
                  label: LANGUAGES[lang].nativeLabel,
                  icon: (
                    <div className="w-5 h-5 rounded-full flex items-center justify-center bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 text-[9px] font-bold tracking-wider">
                      {lang.toUpperCase()}
                    </div>
                  )
                }))}
                variant="default"
                size="sm"
                className="w-40 sm:w-48"
                searchable={false}
              />
            }
          />
        </SettingSection>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <SettingSection
          title={t('settings.notifications')}
          description={t('settings.notificationsDesc')}
          icon={<Bell className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />}
          iconColor="orange"
        >
          <SettingRow
            icon={<Bell className="h-5 w-5 text-mtu-orange-600 dark:text-mtu-orange-400" />}
            label={t('settings.pushNotifications')}
            description={t('settings.pushNotificationsDesc')}
            action={<span className="text-sm text-mtu-gray-400 dark:text-mtu-gray-500">{t('common.comingSoon')}</span>}
          />
          <SettingRow
            icon={<Smartphone className="h-5 w-5 text-mtu-orange-600 dark:text-mtu-orange-400" />}
            label={t('settings.emailNotifications')}
            description={t('settings.emailNotificationsDesc')}
            action={<span className="text-sm text-mtu-gray-400 dark:text-mtu-gray-500">{t('common.comingSoon')}</span>}
          />
        </SettingSection>
      </motion.div>

      {}
      {isStudent && (
        <motion.div variants={itemVariants}>
          <Link
            to="/student/security"
            className="block group"
          >
            <GlassCard
              variant="light"
              padding="md"
              className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20 hover:border-mtu-turquoise-400 dark:hover:border-mtu-turquoise-500/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                  <ShieldCheck className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-mtu-navy-900 dark:text-white">
                    {t('settings.securityPageTitle')}
                  </h3>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                    {t('settings.securityPageHint')}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-mtu-gray-400 group-hover:text-mtu-turquoise-500 transition-colors shrink-0" />
              </div>
            </GlassCard>
          </Link>
        </motion.div>
      )}

      {}
      <motion.div variants={itemVariants}>
        <SettingSection
          title={t('settings.security')}
          description={t('settings.securityDesc')}
          icon={<Lock className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />}
          iconColor="danger"
        >
          <SettingRow
            icon={<Lock className="h-5 w-5 text-mtu-orange-600 dark:text-mtu-orange-400" />}
            label={t('auth.changePassword')}
            description={t('auth.changePasswordDesc')}
            action={
              <Button variant="outline" size="sm" onClick={() => setShowPasswordModal(true)}>
                {t('settings.change')}
              </Button>
            }
          />
          <SettingRow
            icon={<Download className="h-5 w-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />}
            label={t('settings.personalData')}
            description={t('settings.personalDataDesc')}
            action={
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadData('json')}
                  isLoading={downloadingData}
                >
                  JSON
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadData('pdf')}
                  isLoading={downloadingData}
                >
                  PDF
                </Button>
              </div>
            }
          />
          <SettingRow
            icon={<LogOut className="h-5 w-5 text-red-500" />}
            label={t('auth.logout')}
            description={t('auth.logoutConfirm')}
            action={
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-600"
                onClick={() => setShowLogoutConfirm(true)}
              >
                {t('auth.logout')}
              </Button>
            }
          />
        </SettingSection>
      </motion.div>

      {}
      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        title={t('auth.logout')}
        description={t('auth.logoutConfirm')}
        confirmText={t('auth.logout')}
        cancelText={t('common.cancel')}
        variant="danger"
      />

      {}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </motion.div>
  );
}

