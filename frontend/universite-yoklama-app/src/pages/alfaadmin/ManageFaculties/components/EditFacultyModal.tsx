'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { FacultyDetail } from '@/types/faculty.types';
import { updateFacultySchema, type UpdateFacultyFormData } from '../types';

interface EditFacultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  faculty: FacultyDetail | null;
  onSuccess?: () => void;
}

export default function EditFacultyModal({ isOpen, onClose, faculty, onSuccess }: EditFacultyModalProps) {
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UpdateFacultyFormData>({
    resolver: zodResolver(updateFacultySchema),
  });

  useEffect(() => {
    if (faculty) {
      reset({ name: faculty.name, code: faculty.code || '' });
    }
  }, [faculty, reset]);

  const mutation = useMutation({
    mutationFn: (data: UpdateFacultyFormData) => alfaAdminApi.updateFaculty(faculty!.id, {
      name: data.name,
      code: data.code || undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success('Fakülte başarıyla güncellendi');
      onClose();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Fakülte güncellenemedi');
    },
  });

  if (!faculty) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Fakülte Düzenle" size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        <FormField label="Fakülte Adı" error={errors.name?.message} required>
          <Input {...register('name')} placeholder="Fakülte adı" />
        </FormField>
        <FormField label="Fakülte Kodu" error={errors.code?.message}>
          <Input {...register('code')} placeholder="Fakülte kodu (Opsiyonel)" />
        </FormField>
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>İptal</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Güncelleniyor...' : 'Güncelle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
