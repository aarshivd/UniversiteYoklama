'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Lock, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { ApiError } from '@/types/api.types';

import type { CreateTeacherFormData } from '../types';
import { createTeacherSchema } from '../types';

interface CreateTeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateTeacherModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateTeacherModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTeacherFormData>({
    resolver: zodResolver(createTeacherSchema),
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      password: '',
      confirmPassword: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTeacherFormData) => {
      return usersApi.create({
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        userType: 'Teacher',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Öğretmen başarıyla oluşturuldu');
      handleClose();
      onSuccess();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Öğretmen oluşturulamadı');
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((data) => {
    createMutation.mutate(data);
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Yeni Öğretmen Ekle"
      size="lg"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        <GlassCard variant="light" padding="lg">
          <div className="flex items-center gap-3 mb-6">
            <User className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="text-lg font-semibold text-white">Kişisel Bilgiler</h3>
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
            label="E-posta"
            error={errors.email?.message}
            required
            className="mt-4"
          >
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-500" />
              <Input
                {...register('email')}
                type="email"
                placeholder="ornek@mtu.edu.tr"
                className="pl-10"
              />
            </div>
          </FormField>
        </GlassCard>

        <GlassCard variant="light" padding="lg">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="text-lg font-semibold text-white">Şifre</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Şifre"
              error={errors.password?.message}
              required
            >
              <Input
                {...register('password')}
                type="password"
                placeholder="••••••••"
              />
            </FormField>

            <FormField
              label="Şifre Tekrar"
              error={errors.confirmPassword?.message}
              required
            >
              <Input
                {...register('confirmPassword')}
                type="password"
                placeholder="••••••••"
              />
            </FormField>
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="border-white/20"
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Oluşturuluyor...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Öğretmen Oluştur
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
