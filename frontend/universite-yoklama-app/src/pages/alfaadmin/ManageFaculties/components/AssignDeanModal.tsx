'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Building, User } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { FacultyDetail } from '@/types/faculty.types';
import type { FacultyAdmin } from '@/types/admin.types';
import { assignDeanSchema, type AssignDeanFormData } from '../types';

interface AssignDeanModalProps {
  faculty: FacultyDetail | null;
  promotableAdmins: FacultyAdmin[];
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AssignDeanModal({ faculty, promotableAdmins, onClose, onSuccess }: AssignDeanModalProps) {
  const queryClient = useQueryClient();

  const { setValue, watch, handleSubmit, formState: { errors } } = useForm<AssignDeanFormData>({
    resolver: zodResolver(assignDeanSchema),
  });

  const selectedAdminId = watch('superAdminId');

  const mutation = useMutation({
    mutationFn: (data: AssignDeanFormData) => alfaAdminApi.assignDean(faculty!.id, data.superAdminId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      toast.success('Dekan başarıyla atandı');
      onClose();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Dekan atanamadı');
    },
  });

  if (!faculty) return null;

  const adminOptions = [
    { value: '', label: 'Admin seçiniz...' },
    ...promotableAdmins.map((a) => ({
      value: a.id.toString(),
      label: `${a.firstName} ${a.lastName} (${a.departmentName || 'Bölüm yok'})`,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title="Dekan Ata" size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-3">Fakülte</h4>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-mtu-turquoise-500/20">
              <Building className="w-6 h-6 text-mtu-turquoise-400" />
            </div>
            <div>
              <p className="text-white font-medium">{faculty.name}</p>
              {faculty.code && <Badge variant="default" size="sm">{faculty.code}</Badge>}
            </div>
          </div>
        </GlassCard>

        <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <div className="flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-300 text-sm">
              Seçilen admin <strong className="text-white">SuperAdmin (Dekan)</strong> rolüne yükseltilecek ve bu fakültenin yöneticisi olacaktır.
            </p>
          </div>
        </div>

        <FormField label="Dekan Olarak Atanacak Admin" error={errors.superAdminId?.message} required>
          <div className="relative">
            <User className="w-4 h-4 text-mtu-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <Select
              value={selectedAdminId?.toString() || ''}
              onChange={(val) => {
                const numericVal = typeof val === 'number' ? val : Number.parseInt(val, 10);
                setValue('superAdminId', Number.isNaN(numericVal) ? 0 : numericVal);
              }}
              options={adminOptions}
              className="pl-10"
            />
          </div>
        </FormField>

        {promotableAdmins.length === 0 && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
            <p className="text-red-400 text-sm">Uygun admin bulunamadı. Önce bir öğretmeni admin yapmalısınız.</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>İptal</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || promotableAdmins.length === 0}>
            <UserPlus className="w-4 h-4 mr-2" />
            {mutation.isPending ? 'Atanıyor...' : 'Dekan Olarak Ata'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
