'use client';



import { useEffect } from 'react';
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
import { useTranslation } from '@/hooks/useTranslation';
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
  const { t } = useTranslation();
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
      toast.success(t('superAdmin.departmentMgmt.updateSuccess'));
      onClose();
      onSuccess?.();
    },
    onError: (error) => {

      handleApiError(error, { defaultMessage: t('superAdmin.departmentMgmt.updateError') });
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
      title={t('superAdmin.departmentMgmt.editModalTitle')}
      size="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {}
        <div className="flex justify-center">
          <div className="p-4 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
            <Building2 className="w-8 h-8 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
          </div>
        </div>

        {}
        <div className="text-center p-2 rounded-lg glass-inner bg-mtu-navy-50/30! dark:bg-mtu-navy-500/8!">
          <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('superAdmin.departmentMgmt.idLabel', { id: department.id })}</span>
        </div>

        {}
        <FormField
          label={t('superAdmin.departmentMgmt.nameLabel')}
          error={errors.name?.message}
          required
        >
          <Input
            variant="default"
            {...register('name')}
            placeholder={t('superAdmin.departmentMgmt.namePlaceholder')}
          />
        </FormField>

        {}
        <FormField
          label={t('superAdmin.departmentMgmt.codeLabel')}
          error={errors.code?.message}
          helperText={t('superAdmin.departmentMgmt.codeHelper')}
        >
          <Input
            variant="default"
            {...register('code')}
            placeholder={t('superAdmin.departmentMgmt.codePlaceholder')}
            className="uppercase"
            maxLength={20}
          />
        </FormField>

        {}
        <div className="p-4 rounded-lg glass-inner bg-mtu-gold-50/30! dark:bg-mtu-gold-500/5! border-mtu-gold-200/30! dark:border-mtu-gold-500/15!">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-1.5 rounded-md bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
              <Shield className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <span className="text-sm font-medium text-mtu-gold-700 dark:text-mtu-gold-300">{t('superAdmin.departmentMgmt.statusSettingLabel')}</span>
          </div>
          <RadioGroup
            variant="buttons"
            orientation="horizontal"
            glow
            options={[
              { value: 'active', label: t('superAdmin.departmentMgmt.statusActive'), icon: <CheckCircle className="w-4 h-4" /> },
              { value: 'inactive', label: t('superAdmin.departmentMgmt.statusInactive'), icon: <XCircle className="w-4 h-4" /> },
            ]}
            value={isActive ? 'active' : 'inactive'}
            onChange={(val) => setValue('isActive', val === 'active')}
          />
        </div>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting || updateMutation.isPending}
          >
            {t('superAdmin.departmentMgmt.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting || updateMutation.isPending}
          >
            {t('superAdmin.departmentMgmt.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
