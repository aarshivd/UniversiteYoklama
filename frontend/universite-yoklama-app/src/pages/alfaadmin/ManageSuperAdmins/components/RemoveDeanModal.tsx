'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// REMOVE DEAN MODAL — Demote SuperAdmin to Admin with department selection
// ═══════════════════════════════════════════════════════════════════════════════

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, UserMinus, Building, Building2 } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi, departmentsApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import type { AlfaUnifiedUser } from '../types';
import { removeDeanSchema, type RemoveDeanFormData } from '../types';

interface RemoveDeanModalProps {
  user: AlfaUnifiedUser | null;
  onClose: () => void;
}

export default function RemoveDeanModal({ user, onClose }: RemoveDeanModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { setValue, watch, handleSubmit, formState: { errors } } = useForm<RemoveDeanFormData>({
    resolver: zodResolver(removeDeanSchema),
  });

  const selectedDepartmentId = watch('targetDepartmentId');

  // Fetch departments for the dean's faculty
  const { data: departments = [] } = useQuery({
    queryKey: ['departments', user?.facultyId],
    queryFn: () => departmentsApi.getAll(user!.facultyId!),
    enabled: !!user?.facultyId,
  });

  const mutation = useMutation({
    mutationFn: (data: RemoveDeanFormData) =>
      alfaAdminApi.removeDean(user!.id, data.targetDepartmentId),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success('Dekanlık başarıyla kaldırıldı. Kullanıcı Admin rolüne düşürüldü.');
      onClose();
    },
    onError: (error: any) => {
  
      toast.error(error?.response?.data?.message || 'Dekanlık kaldırılamadı');
    },
  });

  if (!user) return null;

  const departmentOptions = [
    { value: '', label: 'Bölüm seçiniz...' },
    ...departments.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title="Dekanlığı Kaldır" size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        {/* Warning Card */}
        <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">Dikkat!</h4>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                Bu işlem geri alınamaz. Dekanlık kaldırıldığında kullanıcı seçilen bölümde
                <Badge variant="info" size="sm" className="mx-1">Danışman</Badge>
                rolüne düşürülecektir.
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

        {/* Target Department Selection */}
        <FormField label="Hedef Bölüm" error={errors.targetDepartmentId?.message} required>
          <>
            <div className="relative">
              <Building2 className="w-4 h-4 text-mtu-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <Select
                value={selectedDepartmentId?.toString() || ''}
                onChange={(val) => {
  
                  const stringVal = String(val);
                  setValue('targetDepartmentId', stringVal ? Number.parseInt(stringVal, 10) : 0);
                }}
                options={departmentOptions}
                className="pl-10"
              />
            </div>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs mt-1">
              Kullanıcı bu bölümde Danışman (Admin) olarak atanacaktır.
            </p>
          </>
        </FormField>

        {/* No Departments Warning */}
        {departments.length === 0 && user.facultyId && (
          <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">Bölüm Bulunamadı</h4>
                <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                  Bu fakültede aktif bölüm bulunmuyor. Dekanlığı kaldırmak için önce bir bölüm oluşturmalısınız.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation */}
        <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20">
          <p className="text-center text-mtu-gray-600 dark:text-mtu-gray-300">
            <strong className="text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</strong> dekanlık yetkisi kaldırılacak ve{' '}
            <Badge variant="info" size="sm">Danışman</Badge> rolüne düşürülecektir.
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="danger" disabled={mutation.isPending || departments.length === 0}>
            <UserMinus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Kaldırılıyor...' : 'Dekanlığı Kaldır'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
