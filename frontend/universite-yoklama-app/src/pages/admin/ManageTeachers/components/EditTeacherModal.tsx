'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { ApiError } from '@/types/api.types';

import type { Teacher, UpdateTeacherFormData } from '../types';
import { updateTeacherSchema } from '../types';

interface EditTeacherModalProps {
  teacher: Teacher;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditTeacherModal({
  teacher,
  onClose,
  onSuccess,
}: EditTeacherModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateTeacherFormData>({
    resolver: zodResolver(updateTeacherSchema),
    defaultValues: {
      email: teacher.email,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
    },
  });

  useEffect(() => {
  
    reset({
      email: teacher.email,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
    });
  }, [teacher, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTeacherFormData) => {
  
      return usersApi.update(teacher.id, {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
      });
    },
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Öğretmen başarıyla güncellendi');
      onClose();
      onSuccess();
    },
    onError: (error: ApiError) => {
  
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Öğretmen güncellenemedi');
    },
  });

  const onSubmit = handleSubmit((data) => {
  
    updateMutation.mutate(data);
  });

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Öğretmen Düzenle"
      size="lg"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <User className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Kişisel Bilgiler</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Ad"
              error={errors.firstName?.message}
              required
            >
              <Input {...register('firstName')} placeholder="Ad" />
            </FormField>

            <FormField
              label="Soyad"
              error={errors.lastName?.message}
              required
            >
              <Input {...register('lastName')} placeholder="Soyad" />
            </FormField>
          </div>

          <FormField
            label={t('auth.email')}
            error={errors.email?.message}
            required
            className="mt-4"
          >
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <Input
                {...register('email')}
                type="email"
                placeholder="ornek@mtu.edu.tr"
                className="pl-10"
              />
            </div>
          </FormField>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
           
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="success"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Güncelleniyor...
              </>
            ) : (
              <>
              
                Güncelle
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
