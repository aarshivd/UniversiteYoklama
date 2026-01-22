'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// EDIT DEPARTMENT MODAL COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Switch } from '@/components/atoms/Switch';
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import type { Department } from '@/types/faculty.types';
import {
  updateDepartmentSchema,
  type UpdateDepartmentFormData,
} from '../types';

interface EditDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  department: Department | null;
  onSuccess?: () => void;
}

export default function EditDepartmentModal({
  isOpen,
  onClose,
  department,
  onSuccess,
}: EditDepartmentModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateDepartmentFormData>({
    resolver: zodResolver(updateDepartmentSchema),
    defaultValues: {
      name: '',
      code: '',
      isActive: true,
    },
  });

  const isActive = watch('isActive');

  // Reset form when department changes
  useEffect(() => {
    if (department && isOpen) {
      reset({
        name: department.name,
        code: department.code || '',
        isActive: department.isActive,
      });
    }
  }, [department, isOpen, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateDepartmentFormData) =>
      superAdminApi.updateDepartment(department!.id, {
        name: data.name,
        code: data.code || undefined,
        isActive: data.isActive,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      toast.success('Bölüm başarıyla güncellendi');
      onClose();
      onSuccess?.();
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Bölüm güncellenemedi' });
    },
  });

  const onSubmit = (data: UpdateDepartmentFormData) => {
    updateMutation.mutate(data);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!department) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Bölüm Düzenle"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="p-4 rounded-2xl bg-mtu-navy-500/20 border border-white/10">
            <Building2 className="w-8 h-8 text-mtu-navy-400" />
          </div>
        </div>

        {/* Department ID (readonly) */}
        <div className="text-center text-sm text-mtu-gray-400">
          Bölüm ID: {department.id}
        </div>

        {/* Department Name */}
        <FormField
          label="Bölüm Adı"
          error={errors.name?.message}
          required
        >
          <Input
            {...register('name')}
            placeholder="Örn: Bilgisayar Mühendisliği"
          />
        </FormField>

        {/* Department Code */}
        <FormField
          label="Bölüm Kodu"
          error={errors.code?.message}
          helperText="İsteğe bağlı. Sadece büyük harf, rakam, tire ve alt çizgi."
        >
          <Input
            {...register('code')}
            placeholder="Örn: BMB"
            className="uppercase"
            maxLength={20}
          />
        </FormField>

        {/* Active Status */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/10">
          <div>
            <p className="text-white font-medium">Aktif Durum</p>
            <p className="text-sm text-mtu-gray-400">
              Bölümün aktif olup olmadığını belirler
            </p>
          </div>
          <Switch
            checked={isActive}
            onChange={(e) => setValue('isActive', e.target.checked)}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting || updateMutation.isPending}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting || updateMutation.isPending}
          >
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  );
}
