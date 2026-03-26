'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// CREATE FACULTY MODAL — Dual-theme glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { createFacultySchema, type CreateFacultyFormData } from '../types';

interface CreateFacultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateFacultyModal({ isOpen, onClose, onSuccess }: CreateFacultyModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateFacultyFormData>({
    resolver: zodResolver(createFacultySchema),
  });

  const mutation = useMutation({
    mutationFn: (data: CreateFacultyFormData) => alfaAdminApi.createFaculty({
      name: data.name,
      code: data.code || undefined,
    }),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success('Fakülte başarıyla oluşturuldu');
      reset();
      onClose();
      onSuccess?.();
    },
    onError: (error: any) => {
  
      toast.error(error?.response?.data?.message || 'Fakülte oluşturulamadı');
    },
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Yeni Fakülte" size="xl">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        <div className="flex items-center gap-3 p-4 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Building className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm">Yeni bir fakülte oluşturun. Fakülte kodu opsiyoneldir.</p>
        </div>
        <FormField label="Fakülte Adı" error={errors.name?.message} required>
          <Input {...register('name')} placeholder="Örn: Mühendislik Fakültesi" />
        </FormField>
        <FormField label="Fakülte Kodu" error={errors.code?.message}>
          <Input {...register('code')} placeholder="Örn: MUH (Opsiyonel)" />
        </FormField>
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Oluşturuluyor...' : 'Oluştur'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
