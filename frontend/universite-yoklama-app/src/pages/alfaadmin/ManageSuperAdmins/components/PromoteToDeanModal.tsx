'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTE TO DEAN MODAL — Promote Admin to SuperAdmin (Dean)
// ═══════════════════════════════════════════════════════════════════════════════

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Building, AlertTriangle, Mail, UserCog } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { Textarea } from '@/components/atoms/Textarea';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import type { FacultyDetail } from '@/types/faculty.types';
import type { AlfaUnifiedUser } from '../types';
import { promoteToDeanSchema, type PromoteToDeanFormData } from '../types';

interface PromoteToDeanModalProps {
  user: AlfaUnifiedUser | null;
  facultiesWithoutDean: FacultyDetail[];
  onClose: () => void;
}

export default function PromoteToDeanModal({ user, facultiesWithoutDean, onClose }: PromoteToDeanModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PromoteToDeanFormData>({
    resolver: zodResolver(promoteToDeanSchema),
  });

  const selectedFacultyId = watch('facultyId');

  const mutation = useMutation({
    mutationFn: (data: PromoteToDeanFormData) =>
      alfaAdminApi.assignDean(data.facultyId, user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success(`${user!.firstName} ${user!.lastName} başarıyla Dekan olarak atandı`);
      reset();
      onClose();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Dekanlık ataması başarısız');
    },
  });

  if (!user) return null;

  const facultyOptions = [
    { value: '', label: 'Fakülte seçiniz...' },
    ...facultiesWithoutDean.map((f) => ({
      value: f.id.toString(),
      label: f.name,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title="Dekan Olarak Ata" size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        {/* Admin Info Card */}
        <div className="p-4 rounded-xl bg-mtu-navy-50/50 dark:bg-mtu-navy-500/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-linear-to-br from-mtu-navy-500 to-mtu-navy-700 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg font-bold">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">{user.firstName} {user.lastName}</h4>
              <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm mt-0.5">
                <Mail className="w-3 h-3" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="info" size="sm">
                  <UserCog className="w-3 h-3 mr-1" />
                  Danışman
                </Badge>
                {user.departmentName && (
                  <Badge variant="secondary" size="sm">{user.departmentName}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="p-4 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
              Bu admin seçilen fakülteye <strong className="text-mtu-navy-900 dark:text-white">Dekan (SuperAdmin)</strong> olarak atanacaktır.
              Dekan, fakültedeki tüm bölümleri ve kullanıcıları yönetme yetkisine sahip olacaktır.
            </p>
          </div>
        </div>

        {/* Faculty Selection */}
        <FormField label="Hedef Fakülte" error={errors.facultyId?.message} required>
          <div className="relative">
            <Building className="w-4 h-4 text-mtu-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <Select
              value={selectedFacultyId?.toString() || ''}
              onChange={(val) => {
                const stringVal = String(val);
                setValue('facultyId', stringVal ? Number.parseInt(stringVal, 10) : 0);
              }}
              options={facultyOptions}
              className="pl-10"
            />
          </div>
        </FormField>

        {/* No Faculties Warning */}
        {facultiesWithoutDean.length === 0 && (
          <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">Uygun Fakülte Yok</h4>
                <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                  Tüm fakültelere dekan atanmış durumda. Yeni bir atama yapabilmek için
                  önce mevcut bir dekanı kaldırmanız gerekebilir.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Optional Note */}
        <FormField label="Not (Opsiyonel)" error={errors.note?.message}>
          <Textarea
            {...register('note')}
            placeholder="Atama ile ilgili not ekleyebilirsiniz..."
            rows={3}
          />
        </FormField>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
            İptal
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || facultiesWithoutDean.length === 0}>
            <UserPlus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Atanıyor...' : 'Dekan Olarak Ata'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
