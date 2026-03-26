import { useTranslation } from '@/hooks/useTranslation';
import { motion } from 'framer-motion';
import { User, Mail, Building2, GraduationCap, Shield, Calendar, Edit2, Hash } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { getRoleLabel, formatDateLong } from '@/utils/formatters';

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

interface ProfileFieldProps {
  icon: React.ReactNode;
  label: string;
  value: string | undefined;
}

function ProfileField({ icon, label, value }: ProfileFieldProps) {
  return (
    <div className="flex items-center gap-4 p-4 bg-white dark:bg-mtu-navy-800 rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700">
      <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/30 flex items-center justify-center">
        {icon}
      </div>
      <div>
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{label}</p>
        <p className="font-medium text-mtu-navy-900 dark:text-white">{value || '-'}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();

  if (isLoading) {
  
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {

    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-mtu-gray-500">{t('profile.userNotFound')}</p>
      </div>
    );
  }

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || t('profile.unnamedUser');

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto space-y-6 overflow-hidden"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{t('profile.myProfile')}</h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('profile.viewAccountInfo')}
          </p>
        </div>
        <Button variant="outline" size="sm" disabled>
          <Edit2 className="h-4 w-4 mr-2" />
          {t('common.edit')}
        </Button>
      </motion.div>

      {/* Profile Card */}
      <motion.div
        variants={itemVariants}
        className="bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 rounded-2xl p-6 text-white"
      >
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold">
            {user.firstName?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{fullName}</h2>
            <p className="text-white/80">{user.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-white/20 rounded-full text-sm">
              {getRoleLabel(user.userType)}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Profile Fields */}
      <motion.div variants={itemVariants} className="grid gap-4 md:grid-cols-2">
        <ProfileField
          icon={<User className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('profile.fullName')}
          value={fullName}
        />
        <ProfileField
          icon={<Mail className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('auth.email')}
          value={user.email}
        />
        {user.studentNumber && (
          <ProfileField
            icon={<Hash className="h-5 w-5 text-mtu-turquoise-500" />}
            label={t('auth.studentNumber')}
            value={user.studentNumber}
          />
        )}
        <ProfileField
          icon={<Shield className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('profile.role')}
          value={getRoleLabel(user.userType)}
        />
        <ProfileField
          icon={<Building2 className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('auth.faculty')}
          value={user.facultyName}
        />
        <ProfileField
          icon={<GraduationCap className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('auth.department')}
          value={user.departmentName}
        />
        <ProfileField
          icon={<Calendar className="h-5 w-5 text-mtu-turquoise-500" />}
          label={t('profile.registrationDate')}
          value={user.createdDate ? formatDateLong(user.createdDate) : undefined}
        />
      </motion.div>
    </motion.div>
  );
}
