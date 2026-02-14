'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, UserMinus, Building, Shield } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { SuperAdminListItem } from '@/types/admin.types';
import type { ApiError } from '@/types/api.types';

interface RemoveDeanModalProps {
  superAdmin: SuperAdminListItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function RemoveDeanModal({ superAdmin, onClose, onSuccess }: RemoveDeanModalProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: number) => alfaAdminApi.removeDean(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success('Dekanlık başarıyla kaldırıldı. Kullanıcı Admin rolüne düşürüldü.');
      onClose();
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Dekanlık kaldırılamadı');
    },
  });

  if (!superAdmin) return null;

  return (
    <Modal isOpen={true} onClose={onClose} title="Dekanlığı Kaldır" size="md">
      <div className="space-y-6">
        <GlassCard variant="light" padding="md" className="border border-yellow-500/30 bg-yellow-500/10">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-yellow-500 font-medium mb-1">Dikkat!</h4>
              <p className="text-mtu-gray-300 text-sm">
                Bu işlem geri alınamaz. Dekanlık kaldırıldığında kullanıcı Admin rolüne düşürülecektir.
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Dekan Bilgileri</h4>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-white font-medium">{superAdmin.firstName} {superAdmin.lastName}</p>
              <p className="text-mtu-gray-400 text-sm">{superAdmin.email}</p>
            </div>
          </div>
        </GlassCard>

        {superAdmin.facultyName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-3">Mevcut Fakülte</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
                <Building className="w-5 h-5 text-mtu-turquoise-400" />
              </div>
              <p className="text-white">{superAdmin.facultyName}</p>
            </div>
          </GlassCard>
        )}

        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <p className="text-center text-mtu-gray-300">
            <strong className="text-white">{superAdmin.firstName} {superAdmin.lastName}</strong> dekanlık yetkisi kaldırılacak ve <Badge variant="info" size="sm">Admin</Badge> rolüne düşürülecektir.
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>İptal</Button>
          <Button variant="danger" onClick={() => mutation.mutate(superAdmin.id)} disabled={mutation.isPending}>
            <UserMinus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Kaldırılıyor...' : 'Dekanlığı Kaldır'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
