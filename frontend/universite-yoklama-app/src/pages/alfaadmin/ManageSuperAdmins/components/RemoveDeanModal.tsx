'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// REMOVE DEAN MODAL — Demote SuperAdmin to Teacher
// ═══════════════════════════════════════════════════════════════════════════════

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, UserMinus, Building } from 'lucide-react';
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
      // TODO: Replace with i18n key later
      toast.success('Dekanlık başarıyla kaldırıldı. Kullanıcı Öğretmen rolüne düşürüldü.');
      onClose();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || 'Dekanlık kaldırılamadı');
    },
  });

  if (!user) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title="Dekanlığı Kaldır" size="md">
      <div className="space-y-6">
        {/* Warning Card */}
        <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">Dikkat!</h4>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                Bu işlem geri alınamaz. Dekanlık kaldırıldığında kullanıcı
                <Badge variant="secondary" size="sm" className="mx-1">{t('courses.teacher')}</Badge>
                rolüne düşürülecektir. Öğretmen olarak bölümüne devam edebilir.
              </p>
            </div>
          </div>
        </div>

        {/* Dean Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">Dekan Bilgileri</h4>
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

        {/* Faculty Info */}
        {user.facultyName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-3">Mevcut Fakülte</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Building className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-mtu-navy-900 dark:text-white">{user.facultyName}</p>
            </div>
          </GlassCard>
        )}

        {/* Confirmation */}
        <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
          <p className="text-center text-mtu-gray-600 dark:text-mtu-gray-300">
            <strong className="text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</strong> dekanlık yetkisi kaldırılacak ve{' '}
            <Badge variant="secondary" size="sm">{t('courses.teacher')}</Badge> rolüne düşürülecektir.
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button variant="danger" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Kaldırılıyor...' : 'Dekanlığı Kaldır'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
