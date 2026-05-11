'use client';

import { useTranslation } from '@/hooks/useTranslation';


import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Building } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import type { AlfaUnifiedUser } from '../types';

interface RemoveDeanModalProps {
  user: AlfaUnifiedUser | null;
  onClose: () => void;
}

export default function RemoveDeanModal({ user, onClose }: RemoveDeanModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => alfaAdminApi.removeDean(user!.id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'teachers'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success(t('alfaAdmin.userManagement.toastRemoveDeanSuccess'));
      onClose();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || t('alfaAdmin.userManagement.toastRemoveDeanError'));
    },
  });

  if (!user) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title={t('alfaAdmin.userManagement.modalRemoveDeanTitle')} size="md">
      <div className="space-y-6">
        {}
        <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">{t('alfaAdmin.userManagement.warningTitle')}</h4>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                {t('alfaAdmin.userManagement.removeDeanWarning1')}
                <Badge variant="secondary" size="sm" className="mx-1">{t('alfaAdmin.userManagement.roleTeacher')}</Badge>
                {t('alfaAdmin.userManagement.removeDeanWarning2')}
              </p>
            </div>
          </div>
        </div>

        {}
        <GlassCard variant="light" padding="md">
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">{t('alfaAdmin.userManagement.deanInfo')}</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-linear-to-br from-mtu-gold-500 to-mtu-gold-700 flex items-center justify-center">
              <span className="text-white font-bold">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium">{user.firstName} {user.lastName}</p>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{user.email}</p>
            </div>
          </div>
        </GlassCard>

        {}
        {user.facultyName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-3">{t('alfaAdmin.userManagement.currentFaculty')}</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Building className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-mtu-navy-900 dark:text-white">{user.facultyName}</p>
            </div>
          </GlassCard>
        )}

        {}
        <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
          <p className="text-center text-mtu-gray-600 dark:text-mtu-gray-300">
            <strong className="text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</strong>{t('alfaAdmin.userManagement.confirmRemoveDean1')}{' '}
            <Badge variant="secondary" size="sm">{t('alfaAdmin.userManagement.roleTeacher')}</Badge> {t('alfaAdmin.userManagement.confirmRemoveDean2')}
          </p>
        </div>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? t('alfaAdmin.userManagement.removing') : t('alfaAdmin.userManagement.removeDeanBtn')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

