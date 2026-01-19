'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// CREATE DEPARTMENT MODAL COMPONENT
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
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import {
  createDepartmentSchema,
  type CreateDepartmentFormData,
} from '../types';

interface CreateDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateDepartmentModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateDepartmentModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateDepartmentFormData>({
    resolver: zodResolver(createDepartmentSchema),
    defaultValues: {
      name: '',
      code: '',
    },
  });

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      reset({ name: '', code: '' });
    }
  }, [isOpen, reset]);

  const createMutation = useMutation({
    mutationFn: (data: CreateDepartmentFormData) =>
      superAdminApi.createDepartment({
        name: data.name,
        code: data.code || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      toast.success('Bölüm başarıyla oluşturuldu');
      reset();
      onClose();
      onSuccess?.();
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Bölüm oluşturulamadı' });
    },
  });

  const onSubmit = (data: CreateDepartmentFormData) => {
    createMutation.mutate(data);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Yeni Bölüm Oluştur"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="p-4 rounded-2xl bg-mtu-navy-500/20 border border-white/10">
            <Building2 className="w-8 h-8 text-mtu-navy-400" />
          </div>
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
            autoFocus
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

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting || createMutation.isPending}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting || createMutation.isPending}
          >
            Oluştur
          </Button>
        </div>
      </form>
    </Modal>
  );
}
