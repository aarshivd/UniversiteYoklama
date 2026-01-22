'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Hash, Lock, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { authApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import type { CreateStudentFormData } from '../types';
import { createStudentSchema } from '../types';

interface CreateStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  faculties: { id: number; name: string }[];
  departments: { id: number; name: string; facultyId: number }[];
}

export default function CreateStudentModal({
  isOpen,
  onClose,
  onSuccess,
  faculties,
  departments,
}: CreateStudentModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      studentNumber: '',
      password: '',
      confirmPassword: '',
      facultyId: undefined,
      departmentId: undefined,
    } satisfies CreateStudentFormData,
  });

  const selectedFacultyId = watch('facultyId');
  const filteredDepartments = departments.filter(
    (d) => d.facultyId === selectedFacultyId
  );

  const createMutation = useMutation({
    mutationFn: (data: CreateStudentFormData) => {
      return authApi.register({
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        studentNumber: data.studentNumber,
        userType: 'Student',
        facultyId: data.facultyId!,
        departmentId: data.departmentId!,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Öğrenci başarıyla oluşturuldu');
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Öğrenci oluşturulamadı');
    },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((data) => {
    createMutation.mutate(data);
  });

  const facultyOptions = [
    { value: '', label: 'Fakülte seçin...' },
    ...faculties.map((f) => ({ value: f.id.toString(), label: f.name })),
  ];

  const departmentOptions = [
    { value: '', label: 'Bölüm seçin...' },
    ...filteredDepartments.map((d) => ({ value: d.id.toString(), label: d.name })),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Yeni Öğrenci Ekle"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <FormField
              label="E-posta"
              error={errors.email?.message}
              required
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

            <FormField
              label="Öğrenci Numarası"
              error={errors.studentNumber?.message}
              required
            >
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-500" />
                <Input
                  {...register('studentNumber')}
                  placeholder="21360859001"
                  className="pl-10"
                />
              </div>
            </FormField>
          </div>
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

        <GlassCard variant="light" padding="lg">
          <h3 className="text-lg font-semibold text-white mb-4">
            Akademik Bilgiler
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Fakülte">
              <Controller
                name="facultyId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() || ''}
                    onChange={(val) => {
                      const strVal = typeof val === 'number' ? val.toString() : val;
                      field.onChange(strVal ? Number.parseInt(strVal, 10) : undefined);
                    }}
                    options={facultyOptions}
                  />
                )}
              />
            </FormField>

            <FormField label="Bölüm">
              <Controller
                name="departmentId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() || ''}
                    onChange={(val) => {
                      const strVal = typeof val === 'number' ? val.toString() : val;
                      field.onChange(strVal ? Number.parseInt(strVal, 10) : undefined);
                    }}
                    options={departmentOptions}
                    disabled={!selectedFacultyId}
                  />
                )}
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
                Öğrenci Oluştur
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
