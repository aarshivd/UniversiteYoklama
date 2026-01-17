import { motion } from 'framer-motion';
import { Settings, Bell, Moon, Sun, Globe, Lock, Smartphone, LogOut } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Switch } from '@/components/atoms/Switch';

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
    <div className="bg-white dark:bg-mtu-navy-800 rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 p-6">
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
    <div className="flex items-center justify-between py-3 border-b border-mtu-gray-100 dark:border-mtu-navy-700 last:border-0">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/30 flex items-center justify-center">
          {icon}
        </div>
        <div>
          <p className="font-medium text-mtu-navy-900 dark:text-white">{label}</p>
          {description && (
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();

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
                onCheckedChange={toggleTheme}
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

      {/* Security */}
      <motion.div variants={itemVariants}>
        <SettingSection title="Güvenlik" description="Hesap güvenlik ayarları">
          <SettingRow
            icon={<Lock className="h-5 w-5 text-mtu-turquoise-500" />}
            label="Şifre Değiştir"
            description="Hesap şifrenizi güncelleyin"
            action={
              <Button variant="outline" size="sm" disabled>
                Değiştir
              </Button>
            }
          />
          <SettingRow
            icon={<LogOut className="h-5 w-5 text-red-500" />}
            label="Çıkış Yap"
            description="Hesabınızdan çıkış yapın"
            action={
              <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={logout}>
                Çıkış
              </Button>
            }
          />
        </SettingSection>
      </motion.div>
    </motion.div>
  );
}
