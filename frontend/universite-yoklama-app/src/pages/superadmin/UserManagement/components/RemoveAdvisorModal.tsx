'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// REMOVE ADVISOR MODAL COMPONENT
// Glassmorphism confirmation modal for demoting admin to teacher
// ═══════════════════════════════════════════════════════════════════════════════

import { AlertTriangle, UserMinus, Building2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { getInitials } from '@/utils/formatters';
import type { UnifiedUser } from '../types';

interface RemoveAdvisorModalProps {
  user: UnifiedUser | null;
  onClose: () => void;
}

export default function RemoveAdvisorModal({
  user,
  onClose,
}: RemoveAdvisorModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (adminId: number) => superAdminApi.removeAdvisor(adminId),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'promotable-teachers'] });
      toast.success('Danışmanlık başarıyla kaldırıldı. Kullanıcı öğretmen rolüne düşürüldü.');
      onClose();
    },
    onError: (error) => {
  
      handleApiError(error, {
        defaultMessage: 'Danışmanlık kaldırılamadı',
      });
    },
  });

  if (!user) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title="Danışmanlığı Kaldır" size="md">
      <div className="space-y-6">
        {/* Warning Message */}
        <div className="p-4 rounded-xl glass-inner bg-mtu-gold-50/40! dark:bg-yellow-500/10! border border-mtu-gold-200/50 dark:border-yellow-500/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-mtu-gold-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-mtu-gold-700 dark:text-yellow-500 font-medium mb-1">Dikkat!</h4>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                Bu işlem geri alınamaz. Danışmanlık kaldırıldığında kullanıcı
                öğretmen rolüne düşürülecektir.
              </p>
            </div>
          </div>
        </div>

        {/* Admin Info */}
        <div className="p-4 rounded-xl glass-inner bg-mtu-navy-50/30! dark:bg-mtu-navy-800/20!">
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">Danışman Bilgileri</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-linear-to-br from-mtu-navy-500 to-mtu-navy-700 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-medium">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Department Info */}
        {user.departmentName && (
          <div className="p-4 rounded-xl glass-inner bg-mtu-turquoise-50/30! dark:bg-mtu-turquoise-500/5!">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-3">Mevcut Danışmanlık</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div>
                <p className="text-mtu-navy-900 dark:text-white">{user.departmentName}</p>
                {user.facultyName && (
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{user.facultyName}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Confirmation */}
        <div className="p-4 rounded-xl glass-inner bg-red-50/40! dark:bg-red-500/10! border border-red-200/50 dark:border-red-500/30">
          <p className="text-center text-mtu-gray-600 dark:text-mtu-gray-300">
            <strong className="text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</strong>{' '}
            adlı kullanıcının danışmanlık yetkisi kaldırılacak ve{' '}
            <strong className="text-mtu-navy-900 dark:text-white">{t('courses.teacher')}</strong> rolüne düşürülecektir.
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            İptal
          </Button>
          <Button
            variant="danger"
            onClick={() => mutation.mutate(user.id)}
            disabled={mutation.isPending}
          >
            <UserMinus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Kaldırılıyor...' : 'Danışmanlığı Kaldır'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
