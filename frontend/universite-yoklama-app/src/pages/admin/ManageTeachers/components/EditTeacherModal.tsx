'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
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
  faculties: { id: number; name: string }[];
  departments: { id: number; name: string; facultyId: number }[];
}

export default function EditTeacherModal({
  teacher,
  onClose,
  onSuccess,
  faculties,
  departments,
}: EditTeacherModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<UpdateTeacherFormData>({
    resolver: zodResolver(updateTeacherSchema),
    defaultValues: {
      email: teacher.email,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      facultyId: teacher.facultyId,
      departmentId: teacher.departmentId,
    },
  });

  useEffect(() => {
    reset({
      email: teacher.email,
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      facultyId: teacher.facultyId,
      departmentId: teacher.departmentId,
    });
  }, [teacher, reset]);

  const selectedFacultyId = watch('facultyId');
  const filteredDepartments = departments.filter(
    (d) => d.facultyId === selectedFacultyId
  );

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTeacherFormData) => {
      return usersApi.update(teacher.id, {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        facultyId: data.facultyId,
        departmentId: data.departmentId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Öğretmen başarıyla güncellendi');
      onClose();
      onSuccess();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.message || 'Öğretmen güncellenemedi');
    },
  });

  const onSubmit = handleSubmit((data) => {
    updateMutation.mutate(data);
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
      isOpen={true}
      onClose={onClose}
      title="Öğretmen Düzenle"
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
                      const numVal = typeof val === 'number' ? val : (val ? parseInt(val, 10) : undefined);
                      field.onChange(numVal);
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
                      const numVal = typeof val === 'number' ? val : (val ? parseInt(val, 10) : undefined);
                      field.onChange(numVal);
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
            onClick={onClose}
            className="border-white/20"
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Güncelleniyor...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Güncelle
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
