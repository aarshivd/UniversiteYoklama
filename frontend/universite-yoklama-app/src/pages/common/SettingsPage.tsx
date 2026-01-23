import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Bell, Moon, Sun, Globe, Lock, Smartphone, LogOut, RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Switch } from '@/components/atoms/Switch';
import { Badge } from '@/components/atoms/Badge';
import { ConfirmModal } from '@/components/organisms/Modal';
import { ChangePasswordModal } from '@/components/organisms/ChangePasswordModal';
import { DeviceChangeModal } from '@/components/organisms/DeviceChangeModal';
import { devicesApi } from '@/services/api/devicesApi';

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
  children: React.ReactNode;
}

function SettingSection({ title, description, children }: SettingSectionProps) {
  return (
    <div className="bg-white dark:bg-mtu-navy-800 rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 p-6 overflow-hidden">
      <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{description}</p>
      )}
      <div className="space-y-4">{children}</div>
    </div>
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
    <div className="flex items-center justify-between gap-4 py-3 border-b border-mtu-gray-100 dark:border-mtu-navy-700 last:border-0">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/30 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{label}</p>
          {description && (
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 truncate">{description}</p>
          )}
        </div>
      </div>
      <div className="shrink-0 pr-6">
        {action}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  // Modal states
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeviceModal, setShowDeviceModal] = useState(false);

  // Student için cihaz bilgisi
  const isStudent = user?.userType === 'Student';

  const { data: myDevice } = useQuery({
    queryKey: ['my-device'],
    queryFn: () => devicesApi.student.getMyDevice(),
    enabled: isStudent,
  });

  const { data: pendingRequest } = useQuery({
    queryKey: ['pending-device-request'],
    queryFn: () => devicesApi.student.getPendingRequest(),
    enabled: isStudent,
  });

  const handleLogout = () => {
    logout();
    setShowLogoutConfirm(false);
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
          <Settings className="h-8 w-8 text-mtu-turquoise-500" />
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">Ayarlar</h1>
        </div>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          Uygulama tercihlerinizi yönetin
        </p>
      </motion.div>

      {/* Appearance */}
      <motion.div variants={itemVariants}>
        <SettingSection title="Görünüm" description="Tema ve görünüm ayarları">
          <SettingRow
            icon={theme === 'dark' ? <Moon className="h-5 w-5 text-mtu-turquoise-500" /> : <Sun className="h-5 w-5 text-mtu-turquoise-500" />}
            label="Karanlık Mod"
            description={theme === 'dark' ? 'Karanlık tema aktif' : 'Aydınlık tema aktif'}
            action={
              <Switch
                checked={theme === 'dark'}
                onChange={() => toggleTheme()}
              />
            }
          />
          <SettingRow
            icon={<Globe className="h-5 w-5 text-mtu-turquoise-500" />}
            label="Dil"
            description="Uygulama dili"
            action={
              <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Türkçe</span>
            }
          />
        </SettingSection>
      </motion.div>

      {/* Notifications */}
      <motion.div variants={itemVariants}>
        <SettingSection title="Bildirimler" description="Bildirim tercihlerinizi yönetin">
          <SettingRow
            icon={<Bell className="h-5 w-5 text-mtu-turquoise-500" />}
            label="Push Bildirimleri"
            description="Tarayıcı bildirimleri"
            action={<Switch disabled />}
          />
          <SettingRow
            icon={<Smartphone className="h-5 w-5 text-mtu-turquoise-500" />}
            label="E-posta Bildirimleri"
            description="Önemli güncellemeler için"
            action={<Switch disabled />}
          />
        </SettingSection>
      </motion.div>

      {/* Device Management - Only for Students */}
      {isStudent && (
        <motion.div variants={itemVariants}>
          <SettingSection title="Cihaz Yönetimi" description="Kayıtlı cihaz bilgileriniz">
            <SettingRow
              icon={<Smartphone className="h-5 w-5 text-mtu-turquoise-500" />}
              label="Kayıtlı Cihaz"
              description={myDevice?.deviceName || 'Henüz cihaz kaydı yok'}
              action={
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  {myDevice ? 'Aktif' : 'Yok'}
                </span>
              }
            />
            {pendingRequest ? (
              <SettingRow
                icon={<RefreshCw className="h-5 w-5 text-amber-500" />}
                label="Bekleyen Talep"
                description="Cihaz değişiklik talebiniz inceleniyor"
                action={<Badge variant="warning" size="sm">Beklemede</Badge>}
              />
            ) : myDevice ? (
              <SettingRow
                icon={<RefreshCw className="h-5 w-5 text-mtu-turquoise-500" />}
                label="Cihaz Değiştir"
                description="Yeni cihazdan giriş yapmak için talep oluşturun"
                action={
                  <Button variant="outline" size="sm" onClick={() => setShowDeviceModal(true)}>
                    Talep Oluştur
                  </Button>
                }
              />
            ) : null}
          </SettingSection>
        </motion.div>
      )}

      {/* Security */}
      <motion.div variants={itemVariants}>
        <SettingSection title="Güvenlik" description="Hesap güvenlik ayarları">
          <SettingRow
            icon={<Lock className="h-5 w-5 text-mtu-turquoise-500" />}
            label="Şifre Değiştir"
            description="Hesap şifrenizi güncelleyin"
            action={
              <Button variant="outline" size="sm" onClick={() => setShowPasswordModal(true)}>
                Değiştir
              </Button>
            }
          />
          <SettingRow
            icon={<LogOut className="h-5 w-5 text-red-500" />}
            label="Çıkış Yap"
            description="Hesabınızdan çıkış yapın"
            action={
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-600"
                onClick={() => setShowLogoutConfirm(true)}
              >
                Çıkış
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
        title="Çıkış Yap"
        description="Hesabınızdan çıkış yapmak istediğinize emin misiniz?"
        confirmText="Çıkış Yap"
        cancelText="İptal"
        variant="danger"
      />

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

      {/* Device Change Modal */}
      <DeviceChangeModal
        isOpen={showDeviceModal}
        onClose={() => setShowDeviceModal(false)}
      />
    </motion.div>
  );
}
