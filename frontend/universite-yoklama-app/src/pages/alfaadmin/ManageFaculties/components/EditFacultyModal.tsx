'use client';

import { useTranslation } from '@/hooks/useTranslation';


import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { AcademicUnitType, type FacultyDetail } from '@/types/faculty.types';
import { updateFacultySchema, type UpdateFacultyFormData } from '../types';

interface EditFacultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  faculty: FacultyDetail | null;
  onSuccess?: () => void;
}

export default function EditFacultyModal({ isOpen, onClose, faculty, onSuccess }: EditFacultyModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<UpdateFacultyFormData>({
    resolver: zodResolver(updateFacultySchema),
  });

  useEffect(() => {

    if (faculty) {
      reset({ name: faculty.name, code: faculty.code || '', type: faculty.type });
    }
  }, [faculty, reset]);

  const mutation = useMutation({
    mutationFn: (data: UpdateFacultyFormData) => alfaAdminApi.updateFaculty(faculty!.id, {
      name: data.name,
      code: data.code || undefined,
      type: data.type,
    }),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      toast.success(t('alfaAdmin.facultyMgmt.updateSuccess'));
      onClose();
      onSuccess?.();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || t('alfaAdmin.facultyMgmt.updateError'));
    },
  });

  if (!faculty) return null;

  const unitTypeOptions = [
    { value: AcademicUnitType.Fakulte, label: t('alfaAdmin.facultyMgmt.unitTypeFakulte') },
    { value: AcademicUnitType.Yuksekokul, label: t('alfaAdmin.facultyMgmt.unitTypeYuksekokul') },
    { value: AcademicUnitType.MeslekYuksekokulu, label: t('alfaAdmin.facultyMgmt.unitTypeMeslekYuksekokulu') },
    { value: AcademicUnitType.Enstitu, label: t('alfaAdmin.facultyMgmt.unitTypeEnstitu') },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('alfaAdmin.facultyMgmt.editModalTitle')} size="xl">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        <div className="flex items-center gap-3 p-4 rounded-xl bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
            <Edit className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 text-sm">{t('alfaAdmin.facultyMgmt.editModalDesc')}</p>
        </div>
        <FormField label={t('alfaAdmin.facultyMgmt.facultyNameLabel')} error={errors.name?.message} required>
          <Input {...register('name')} placeholder={t('alfaAdmin.facultyMgmt.editFacultyNamePlaceholder')} />
        </FormField>
        <FormField label={t('alfaAdmin.facultyMgmt.unitTypeLabel')} error={errors.type?.message} required>
          <Select
            options={unitTypeOptions}
            value={watch('type')}
            onChange={(v) => setValue('type', v as AcademicUnitType)}
          />
        </FormField>
        <FormField label={t('alfaAdmin.facultyMgmt.facultyCodeLabel')} error={errors.code?.message}>
          <Input {...register('code')} placeholder={t('alfaAdmin.facultyMgmt.editFacultyCodePlaceholder')} />
        </FormField>
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? t('alfaAdmin.facultyMgmt.updating') : t('alfaAdmin.facultyMgmt.update')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
