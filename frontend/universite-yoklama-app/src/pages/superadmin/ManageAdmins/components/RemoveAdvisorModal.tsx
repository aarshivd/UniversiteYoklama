'use client';

import { AlertTriangle, UserMinus, Building2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { getInitials } from '@/utils/formatters';
import type { UserListItem } from '@/types/user.types';

interface RemoveAdvisorModalProps {
  admin: UserListItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function RemoveAdvisorModal({
  admin,
  onClose,
  onSuccess,
}: RemoveAdvisorModalProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (adminId: number) => superAdminApi.removeAdvisor(adminId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      toast.success('Danışmanlık başarıyla kaldırıldı. Kullanıcı öğretmen rolüne düşürüldü.');
      onClose();
      onSuccess?.();
    },
    onError: (error) => {
      handleApiError(error, {
        defaultMessage: 'Danışmanlık kaldırılamadı',
      });
    },
  });

  if (!admin) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title="Danışmanlığı Kaldır" size="md">
      <div className="space-y-6">
        {/* Warning Message */}
        <GlassCard
          variant="light"
          padding="md"
          className="border border-yellow-500/30 bg-yellow-500/10"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-yellow-500 font-medium mb-1">Dikkat!</h4>
              <p className="text-mtu-gray-300 text-sm">
                Bu işlem geri alınamaz. Danışmanlık kaldırıldığında kullanıcı
                öğretmen rolüne düşürülecektir.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Admin Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Admin Bilgileri</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-mtu-navy-500 flex items-center justify-center">
              <span className="text-white font-medium">
                {getInitials(`${admin.firstName} ${admin.lastName}`)}
              </span>
            </div>
            <div>
              <p className="text-white font-medium">
                {admin.firstName} {admin.lastName}
              </p>
              <p className="text-mtu-gray-400 text-sm">{admin.email}</p>
            </div>
          </div>
        </GlassCard>

        {/* Department Info */}
        {admin.departmentName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-3">Mevcut Danışmanlık</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Building2 className="w-5 h-5 text-mtu-turquoise-400" />
              </div>
              <div>
                <p className="text-white">{admin.departmentName}</p>
                {admin.facultyName && (
                  <p className="text-sm text-mtu-gray-400">{admin.facultyName}</p>
                )}
              </div>
            </div>
          </GlassCard>
        )}

        {/* Confirmation */}
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <p className="text-center text-mtu-gray-300">
            <strong className="text-white">{admin.firstName} {admin.lastName}</strong>{' '}
            adlı kullanıcının danışmanlık yetkisi kaldırılacak ve{' '}
            <strong className="text-white">Öğretmen</strong> rolüne düşürülecektir.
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
            onClick={() => mutation.mutate(admin.id)}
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
