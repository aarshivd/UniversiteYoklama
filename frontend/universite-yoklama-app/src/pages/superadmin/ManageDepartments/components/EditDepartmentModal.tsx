'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// EDIT DEPARTMENT MODAL COMPONENT
// Glassmorphism modal with gradient Switch, gold status section
// ═══════════════════════════════════════════════════════════════════════════════

import {
 useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Shield, CheckCircle, XCircle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { RadioGroup } from '@/components/atoms/RadioGroup';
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
      size="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="p-4 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <Building2 className="w-8 h-8 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
          </div>
        </div>

        {/* Department ID (readonly) */}
        <div className="text-center p-2 rounded-lg glass-inner bg-mtu-navy-50/30! dark:bg-mtu-navy-500/8!">
          <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm ID: {department.id}</span>
        </div>

        {/* Department Name */}
        <FormField
          label="Bölüm Adı"
          error={errors.name?.message}
          required
        >
          <Input
            variant="default"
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
            variant="default"
            {...register('code')}
            placeholder="Örn: BMB"
            className="uppercase"
            maxLength={20}
          />
        </FormField>

        {/* Active Status — Gold-tinted section with RadioGroup buttons */}
        <div className="p-4 rounded-lg glass-inner bg-mtu-gold-50/30! dark:bg-mtu-gold-500/5! border-mtu-gold-200/30! dark:border-mtu-gold-500/15!">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-1.5 rounded-md bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
              <Shield className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <span className="text-sm font-medium text-mtu-gold-700 dark:text-mtu-gold-300">Durum Ayarı</span>
          </div>
          <RadioGroup
            variant="buttons"
            orientation="horizontal"
            glow
            options={[
              { value: 'active', label: 'Aktif', icon: <CheckCircle className="w-4 h-4" /> },
              { value: 'inactive', label: 'Pasif', icon: <XCircle className="w-4 h-4" /> },
            ]}
            value={isActive ? 'active' : 'inactive'}
            onChange={(val) => setValue('isActive', val === 'active')}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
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
