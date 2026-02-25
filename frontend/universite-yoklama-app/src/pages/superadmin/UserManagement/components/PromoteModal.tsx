'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTE MODAL COMPONENT
// Glassmorphism modal for promoting teacher to department advisor
// ═══════════════════════════════════════════════════════════════════════════════

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Building2, AlertTriangle, Mail, BookOpen } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { Textarea } from '@/components/atoms/Textarea';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { getInitials } from '@/utils/formatters';
import type { UnifiedUser, DepartmentOption, PromoteTeacherFormData } from '../types';
import { promoteTeacherSchema } from '../types';

interface PromoteModalProps {
  user: UnifiedUser | null;
  departmentsWithoutAdvisor: DepartmentOption[];
  onClose: () => void;
}

export default function PromoteModal({
  user,
  departmentsWithoutAdvisor,
  onClose,
}: PromoteModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PromoteTeacherFormData>({
    resolver: zodResolver(promoteTeacherSchema),
  });

  const selectedDepartmentId = watch('departmentId');

  const mutation = useMutation({
    mutationFn: (data: PromoteTeacherFormData) =>
      superAdminApi.assignDepartmentAdvisor(data.departmentId, user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'promotable-teachers'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'admins'] });
      toast.success(`${user!.firstName} ${user!.lastName} başarıyla bölüm danışmanı olarak atandı`);
      reset();
      onClose();
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Yükseltme işlemi başarısız' });
    },
  });

  const onSubmit = (data: PromoteTeacherFormData) => {
    mutation.mutate(data);
  };

  if (!user) return null;

  const departmentOptions = [
    { value: '', label: 'Bölüm seçiniz...' },
    ...departmentsWithoutAdvisor.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Öğretmeni Danışman Olarak Ata"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Teacher Info Card */}
        <div className="p-4 rounded-xl glass-inner bg-mtu-navy-50/30! dark:bg-mtu-navy-800/20!">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-linear-to-br from-mtu-navy-500 to-mtu-navy-700 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg font-bold">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">
                {user.firstName} {user.lastName}
              </h4>
              <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm mt-0.5">
                <Mail className="w-3 h-3" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {user.departmentName && (
                  <Badge variant="secondary" size="sm">
                    <Building2 className="w-3 h-3 mr-1" />
                    {user.departmentName}
                  </Badge>
                )}
                {user.courseCount !== undefined && (
                  <Badge variant="info" size="sm">
                    <BookOpen className="w-3 h-3 mr-1" />
                    {user.courseCount} ders
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="p-4 rounded-xl glass-inner bg-mtu-turquoise-50/40! dark:bg-mtu-turquoise-500/8! border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
              Bu öğretmen seçilen bölüme <strong className="text-mtu-navy-900 dark:text-white">Bölüm Danışmanı (Admin)</strong> olarak atanacaktır.
              Danışman, bölümdeki öğrenci ve dersleri yönetme yetkisine sahip olacaktır.
            </p>
          </div>
        </div>

        {/* Department Selection */}
        <FormField
          label="Hedef Bölüm"
          error={errors.departmentId?.message}
          required
        >
          <Select
            value={selectedDepartmentId?.toString() || ''}
            onChange={(val) => {
              const stringVal = String(val);
              setValue('departmentId', stringVal ? Number.parseInt(stringVal, 10) : 0);
            }}
            options={departmentOptions}
          />
        </FormField>

        {/* No Available Departments Warning */}
        {departmentsWithoutAdvisor.length === 0 && (
          <div className="p-4 rounded-xl glass-inner bg-mtu-gold-50/40! dark:bg-yellow-500/10! border border-mtu-gold-200/50 dark:border-yellow-500/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-mtu-gold-700 dark:text-yellow-500 font-medium mb-1">Uygun Bölüm Yok</h4>
                <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                  Tüm bölümlere danışman atanmış durumda. Yeni bir atama yapabilmek için
                  önce mevcut bir danışmanı kaldırmanız gerekebilir.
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

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-100 dark:border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="turquoise"
            disabled={mutation.isPending || departmentsWithoutAdvisor.length === 0}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Atanıyor...' : 'Danışman Olarak Ata'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
