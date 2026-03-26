import { useTranslation } from '@/hooks/useTranslation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Bell, Moon, Sun, Globe, Lock, Smartphone, LogOut, Fingerprint, Trash2, Plus, ShieldCheck, AlertCircle, Download } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { LANGUAGES, type Language } from '@/i18n';

import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ConfirmModal } from '@/components/organisms/Modal';
import { ChangePasswordModal } from '@/components/organisms/ChangePasswordModal';
import { webAuthnApi } from '@/services/api/webAuthnApi';
import { usersApi } from '@/services/api/usersApi';
import { useWebAuthn } from '@/hooks/useWebAuthn';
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
  const { t, language, setLanguage, dateLocale } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  const queryClient = useQueryClient();

  // Modal states
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteCredential, setShowDeleteCredential] = useState<number | null>(null);
  const [webAuthnError, setWebAuthnError] = useState<string | null>(null);
  const [downloadingData, setDownloadingData] = useState(false);

  // WebAuthn hook
  const { isSupported: webAuthnSupported, registerCredential, isLoading: webAuthnRegistering } = useWebAuthn();

  // Student için cihaz bilgisi
  const isStudent = user?.userType === 'Student';

  // WebAuthn credentials
  const { data: webAuthnCredentials, isLoading: credentialsLoading } = useQuery({
    queryKey: ['webauthn-credentials'],
    queryFn: () => webAuthnApi.getCredentials(),
    enabled: isStudent,
  });

  const handleRegisterWebAuthn = async () => {

    setWebAuthnError(null);
    const result = await registerCredential(t('settings.biometricDevice'));
    if (result?.success) {
      queryClient.invalidateQueries({ queryKey: ['webauthn-credentials'] });
    } else {
      setWebAuthnError(result?.message || t('settings.registerBiometric'));
    }
  };

  const handleDeleteCredential = async (credentialId: number) => {

    try {
      await webAuthnApi.deleteCredential(credentialId);
      queryClient.invalidateQueries({ queryKey: ['webauthn-credentials'] });
      setShowDeleteCredential(null);
    } catch {
      setWebAuthnError(t('common.error'));
    }
  };

  const handleLogout = () => {
  
    logout();
    setShowLogoutConfirm(false);
  };

  const handleDownloadData = async () => {

    setDownloadingData(true);
    try {
      const blob = await usersApi.downloadMyData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `personal-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Error handled silently — user sees button return to normal state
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
      {/* Header */}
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

      {/* Appearance */}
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

      {/* Notifications */}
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

      {/* WebAuthn / Biometric Management - Only for Students */}
      {isStudent && (
        <motion.div variants={itemVariants}>
          <SettingSection
            title={t('settings.biometric')}
            description={t('settings.biometricDesc')}
            icon={<Fingerprint className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />}
            iconColor="turquoise"
          >
            {!webAuthnSupported ? (
              <GlassCard
                variant="mini"
                padding="sm"
                className="!bg-mtu-orange-100/50 dark:!bg-mtu-orange-500/10 !border-mtu-orange-300 dark:!border-mtu-orange-500/30"
              >
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-mtu-orange-600 dark:text-mtu-orange-400 shrink-0" />
                  <p className="text-sm text-mtu-orange-700 dark:text-mtu-orange-400">
                    {t('settings.biometricNotSupported')}
                  </p>
                </div>
              </GlassCard>
            ) : (
              <>
                {/* Error */}
                {webAuthnError && (
                  <GlassCard
                    variant="mini"
                    padding="sm"
                    className="!bg-mtu-orange-100/50 dark:!bg-mtu-orange-500/10 !border-mtu-orange-300 dark:!border-mtu-orange-500/30"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-mtu-orange-600 dark:text-mtu-orange-400 shrink-0" />
                      <p className="text-sm text-mtu-orange-600 dark:text-mtu-orange-400">{webAuthnError}</p>
                    </div>
                  </GlassCard>
                )}

                {/* Credential List */}
                {credentialsLoading ? (
                  <div className="py-4 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.loading')}</div>
                ) : webAuthnCredentials?.credentials && webAuthnCredentials.credentials.length > 0 ? (
                  <div className="space-y-2">
                    {webAuthnCredentials.credentials.map((cred) => (
                      <GlassCard
                        key={cred.id}
                        variant="mini"
                        padding="sm"
                        hover="lift"
                        className="!rounded-xl"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 flex items-center justify-center shrink-0">
                              <ShieldCheck className="h-4.5 w-4.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-sm text-mtu-navy-900 dark:text-white truncate">
                                {cred.deviceName || t('settings.biometricDevice')}
                              </p>
                              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                                {t('settings.registered')}: {new Date(cred.registeredAt).toLocaleDateString(dateLocale)}
                                {cred.lastUsedAt && ` • ${t('settings.lastUsed')}: ${new Date(cred.lastUsedAt).toLocaleDateString(dateLocale)}`}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-600 shrink-0"
                            onClick={() => setShowDeleteCredential(cred.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                ) : (
                  <GlassCard variant="mini" padding="sm">
                    <div className="flex items-center gap-3">
                      <Fingerprint className="h-5 w-5 text-mtu-gray-500 dark:text-mtu-gray-400 shrink-0" />
                      <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                        {t('settings.noBiometricDevice')}
                      </p>
                    </div>
                  </GlassCard>
                )}

                {/* Register New */}
                <SettingRow
                  icon={<Plus className="h-5 w-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />}
                  label={t('settings.registerBiometric')}
                  description={t('settings.registerBiometricDesc')}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRegisterWebAuthn}
                      isLoading={webAuthnRegistering}
                      loadingText={t('settings.waiting')}
                      leftIcon={Fingerprint}
                    >
                      {t('settings.register')}
                    </Button>
                  }
                />
              </>
            )}
          </SettingSection>
        </motion.div>
      )}

      {/* Security */}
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
              <Button variant="outline" size="sm" onClick={handleDownloadData} isLoading={downloadingData}>
                {t('common.download')}
              </Button>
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

      {/* Logout Confirmation Modal */}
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

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

      {/* WebAuthn Credential Delete Confirm */}
      <ConfirmModal
        isOpen={showDeleteCredential !== null}
        onClose={() => setShowDeleteCredential(null)}
        onConfirm={() => showDeleteCredential !== null && handleDeleteCredential(showDeleteCredential)}
        title={t('settings.deleteBiometric')}
        description={t('settings.deleteBiometricConfirm')}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant="danger"
      />
    </motion.div>
  );
}
