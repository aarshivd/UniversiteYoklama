import { useState, useRef } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Building2, GraduationCap, Shield, Calendar, Camera, Trash2, Hash, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { toast } from '@/components/molecules/Toast';
import { getRoleLabel, formatDateLong } from '@/utils/formatters';
import { fileUploadApi } from '@/services/api/fileUploadApi';
import { PROFILE_PHOTO_CONFIG, bytesToMB } from '@/constants/fileConfig';
import { handleApiError } from '@/utils/errorHandler';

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
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoVersion, setPhotoVersion] = useState<number>(Date.now());
  const [showFallback, setShowFallback] = useState<boolean>(false);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => fileUploadApi.uploadProfilePhoto(file),
    onSuccess: () => {
      toast.success(t('profile.photoUpdatedToast'));
      setPhotoVersion(Date.now());
      setShowFallback(false);
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (err) => handleApiError(err, { defaultMessage: t('profile.photoUploadError') }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => fileUploadApi.deleteProfilePhoto(),
    onSuccess: () => {
      toast.success(t('profile.photoDeletedToast'));
      setShowFallback(true);
      setPhotoVersion(Date.now());
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
    onError: (err) => handleApiError(err, { defaultMessage: t('profile.photoDeleteError') }),
  });

  const handlePickFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > PROFILE_PHOTO_CONFIG.maxSizeBytes) {
        toast.error(t('profile.photoFileTooLarge', { size: bytesToMB(PROFILE_PHOTO_CONFIG.maxSizeBytes) }));
        e.target.value = '';
        return;
      }
      if (!PROFILE_PHOTO_CONFIG.allowedTypes.includes(file.type)) {
        toast.error(t('profile.photoFileTypeInvalid'));
        e.target.value = '';
        return;
      }
      uploadMutation.mutate(file);
    }
    e.target.value = '';
  };

  const handleDeletePhoto = () => {
    if (window.confirm(t('profile.removePhotoConfirm'))) {
      deleteMutation.mutate();
    }
  };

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
  const photoUrl = !showFallback ? fileUploadApi.getProfilePhotoUrl(user.id, photoVersion) : null;
  const isProcessing = uploadMutation.isPending || deleteMutation.isPending;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto space-y-6 overflow-hidden"
    >
      {}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{t('profile.myProfile')}</h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('profile.viewAccountInfo')}
          </p>
        </div>
      </motion.div>

      {}
      <motion.div
        variants={itemVariants}
        className="bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 rounded-2xl p-6 text-white"
      >
        <div className="flex items-center gap-6 flex-wrap">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold overflow-hidden">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                  onError={() => setShowFallback(true)}
                />
              ) : (
                <span>{user.firstName?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || 'U'}</span>
              )}
              {isProcessing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                  <Loader2 className="w-6 h-6 animate-spin text-white" />
                </div>
              )}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold truncate">{fullName}</h2>
            <p className="text-white/80 truncate">{user.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-white/20 rounded-full text-sm">
              {getRoleLabel(user.userType)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <Button variant="outline" size="sm" onClick={handlePickFile} disabled={isProcessing} className="bg-white/10 text-white border-white/30 hover:bg-white/20">
              <Camera className="w-4 h-4 mr-2" />
              {t('profile.changePhoto')}
            </Button>
            {!showFallback && (
              <Button variant="outline" size="sm" onClick={handleDeletePhoto} disabled={isProcessing} className="bg-white/10 text-white border-white/30 hover:bg-red-500/30">
                <Trash2 className="w-4 h-4 mr-2" />
                {t('profile.removePhoto')}
              </Button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={PROFILE_PHOTO_CONFIG.acceptAttribute}
              className="sr-only"
              onChange={handleFileChange}
            />
          </div>
        </div>
      </motion.div>

      {}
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
