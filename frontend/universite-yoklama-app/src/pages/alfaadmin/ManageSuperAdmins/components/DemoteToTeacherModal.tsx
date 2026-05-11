'use client';

import { useTranslation } from '@/hooks/useTranslation';


import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Building2, UserCog, Mail } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import type { AlfaUnifiedUser } from '../types';

interface DemoteToTeacherModalProps {
  user: AlfaUnifiedUser | null;
  onClose: () => void;
}

export default function DemoteToTeacherModal({ user, onClose }: DemoteToTeacherModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: number) => alfaAdminApi.demoteAdminToTeacher(id),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'teachers'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success(t('alfaAdmin.userManagement.toastDemoteSuccess', { name: `${user!.firstName} ${user!.lastName}` }));
      onClose();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || t('alfaAdmin.userManagement.toastDemoteError'));
    },
  });

  if (!user) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title={t('alfaAdmin.userManagement.modalDemoteTitle')} size="md">
      <div className="space-y-6">
        {}
        <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">{t('alfaAdmin.userManagement.warningTitle')}</h4>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                {t('alfaAdmin.userManagement.demoteWarning1')}
                <Badge variant="secondary" size="sm" className="mx-1">{t('alfaAdmin.userManagement.roleTeacher')}</Badge>
                {t('alfaAdmin.userManagement.demoteWarning2')}
              </p>
            </div>
          </div>
        </div>

        {}
        <GlassCard variant="light" padding="md">
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">{t('alfaAdmin.userManagement.adminInfo')}</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-linear-to-br from-mtu-navy-500 to-mtu-navy-700 flex items-center justify-center">
              <span className="text-white font-bold">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium">{user.firstName} {user.lastName}</p>
              <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">
                <Mail className="w-3 h-3" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="info" size="sm">
                  <UserCog className="w-3 h-3 mr-1" />
                  {t('alfaAdmin.userManagement.roleAdmin')}
                </Badge>
              </div>
            </div>
          </div>
        </GlassCard>

        {}
        {user.departmentName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-3">{t('alfaAdmin.userManagement.currentDepartment')}</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-mtu-navy-900 dark:text-white">{user.departmentName}</p>
            </div>
          </GlassCard>
        )}

        {}
        <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
          <p className="text-center text-mtu-gray-600 dark:text-mtu-gray-300">
            <strong className="text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</strong>{t('alfaAdmin.userManagement.confirmDemote1')}{' '}
            <Badge variant="secondary" size="sm">{t('alfaAdmin.userManagement.roleTeacher')}</Badge> {t('alfaAdmin.userManagement.confirmDemote2')}
          </p>
        </div>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={() => mutation.mutate(user.id)} disabled={mutation.isPending}>
            {mutation.isPending ? t('alfaAdmin.userManagement.demoting') : t('alfaAdmin.userManagement.demoteToTeacherBtn')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

