'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Building2, AlertTriangle, Mail, BookOpen } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { Textarea } from '@/components/atoms/Textarea';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { superAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import type { FacultyTeacher } from '@/types/admin.types';
import type { DepartmentOption, PromoteTeacherFormData } from '../types';
import { promoteTeacherSchema } from '../types';

interface PromoteModalProps {
  teacher: FacultyTeacher | null;
  departmentsWithoutAdvisor: DepartmentOption[];
  onClose: () => void;
  onSuccess?: () => void;
}

export default function PromoteModal({
  teacher,
  departmentsWithoutAdvisor,
  onClose,
  onSuccess,
}: PromoteModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PromoteTeacherFormData>({
    resolver: zodResolver(promoteTeacherSchema),
  });

  const selectedDepartmentId = watch('departmentId');

  const mutation = useMutation({
    mutationFn: (data: PromoteTeacherFormData) =>
      superAdminApi.assignDepartmentAdvisor(data.departmentId, teacher!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'promotable-teachers'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'departments'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'admins'] });
      toast.success(`${teacher!.firstName} ${teacher!.lastName} başarıyla bölüm danışmanı olarak atandı`);
      reset();
      onClose();
      onSuccess?.();
    },
    onError: (error) => {
      handleApiError(error, { defaultMessage: 'Yükseltme işlemi başarısız' });
    },
  });

  const onSubmit = (data: PromoteTeacherFormData) => {
    mutation.mutate(data);
  };

  if (!teacher) return null;

  const departmentOptions = [
    { value: '', label: 'Bölüm seçiniz...' },
    ...departmentsWithoutAdvisor.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Öğretmeni Danışman Olarak Ata"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Teacher Info Card */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Öğretmen Bilgileri</h4>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-mtu-navy-500 flex items-center justify-center">
              <span className="text-white text-lg font-bold">
                {teacher.firstName[0]}
                {teacher.lastName[0]}
              </span>
            </div>
            <div className="flex-1">
              <h4 className="text-white font-medium">
                {teacher.firstName} {teacher.lastName}
              </h4>
              <div className="flex items-center gap-1 text-mtu-gray-400 text-sm">
                <Mail className="w-3 h-3" />
                <span>{teacher.email}</span>
              </div>
              <div className="flex items-center gap-3 mt-2">
                {teacher.departmentName && (
                  <Badge variant="default" size="sm">
                    <Building2 className="w-3 h-3 mr-1" />
                    {teacher.departmentName}
                  </Badge>
                )}
                <Badge variant="info" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {teacher.courseCount} ders
                </Badge>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Info Banner */}
        <GlassCard
          variant="light"
          padding="md"
          className="border border-mtu-turquoise-500/30 bg-mtu-turquoise-500/10"
        >
          <div className="flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-mtu-turquoise-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-mtu-gray-300 text-sm">
                Bu öğretmen seçilen bölüme <strong className="text-white">Bölüm Danışmanı (Admin)</strong> olarak atanacaktır.
                Danışman, bölümdeki öğrenci ve dersleri yönetme yetkisine sahip olacaktır.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Department Selection */}
        <FormField
          label="Hedef Bölüm"
          error={errors.departmentId?.message}
          required
        >
          <Select
            value={selectedDepartmentId?.toString() || ''}
            onChange={(val) => {
              const stringVal = String(val);
              setValue('departmentId', stringVal ? Number.parseInt(stringVal, 10) : 0);
            }}
            options={departmentOptions}
          />
        </FormField>

        {/* No Available Departments Warning */}
        {departmentsWithoutAdvisor.length === 0 && (
          <GlassCard
            variant="light"
            padding="md"
            className="border border-yellow-500/30 bg-yellow-500/10"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-yellow-500 font-medium mb-1">Uygun Bölüm Yok</h4>
                <p className="text-mtu-gray-300 text-sm">
                  Tüm bölümlere danışman atanmış durumda. Yeni bir atama yapabilmek için
                  önce mevcut bir danışmanı kaldırmanız gerekebilir.
                </p>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Optional Note */}
        <FormField label="Not (Opsiyonel)" error={errors.note?.message}>
          <Textarea
            {...register('note')}
            placeholder="Atama ile ilgili not ekleyebilirsiniz..."
            rows={3}
          />
        </FormField>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending || departmentsWithoutAdvisor.length === 0}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Atanıyor...' : 'Danışman Olarak Ata'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
