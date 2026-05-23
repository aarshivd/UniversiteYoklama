'use client';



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
import { useTranslation } from '@/hooks/useTranslation';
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
  const { t } = useTranslation();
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
      toast.success(t('superAdmin.departmentMgmt.createSuccess'));
      reset();
      onClose();
      onSuccess?.();
    },
    onError: (error) => {

      handleApiError(error, { defaultMessage: t('superAdmin.departmentMgmt.createError') });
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
      title={t('superAdmin.departmentMgmt.createModalTitle')}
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
        <div className="p-3 rounded-lg glass-inner bg-mtu-turquoise-50/40! dark:bg-mtu-turquoise-500/8! border-mtu-turquoise-200/40! dark:border-mtu-turquoise-500/15!">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex-shrink-0" />
            <p className="text-sm text-mtu-turquoise-700 dark:text-mtu-turquoise-300">{t('superAdmin.departmentMgmt.createModalDesc')}</p>
          </div>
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
            autoFocus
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
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting || createMutation.isPending}
          >
            {t('superAdmin.departmentMgmt.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting || createMutation.isPending}
          >
            {t('superAdmin.departmentMgmt.create')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
