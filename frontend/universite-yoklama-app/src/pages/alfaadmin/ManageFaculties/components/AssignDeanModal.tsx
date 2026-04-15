'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// ASSIGN DEAN MODAL — Dual-theme with MTU colors
// ═══════════════════════════════════════════════════════════════════════════════

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Building, User, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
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
  const { t } = useTranslation();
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
      toast.success(t('alfaAdmin.facultyMgmt.assignDeanSuccess'));
      onClose();
      onSuccess?.();
    },
    onError: (error: any) => {
  
      toast.error(error?.response?.data?.message || t('alfaAdmin.facultyMgmt.assignDeanError'));
    },
  });

  if (!faculty) return null;

  const adminOptions = [
    { value: '', label: t('alfaAdmin.facultyMgmt.assignDeanPlaceholder') },
    ...promotableAdmins.map((a) => ({
      value: a.id.toString(),
      label: `${a.firstName} ${a.lastName} (${a.departmentName || t('alfaAdmin.facultyMgmt.assignDeanNoDept')})`,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title={t('alfaAdmin.facultyMgmt.assignDeanTitle')} size="xl">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        {/* Faculty Info */}
        <div className="p-4 rounded-xl bg-mtu-turquoise-50/50 dark:bg-white/5 border border-mtu-turquoise-200/50 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
              <Building className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium">{faculty.name}</p>
              {faculty.code && <Badge variant="secondary" size="sm">{faculty.code}</Badge>}
            </div>
          </div>
        </div>

        {/* Warning */}
        <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <UserPlus className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-700 dark:text-mtu-gray-300 text-sm" dangerouslySetInnerHTML={{ __html: t('alfaAdmin.facultyMgmt.assignDeanWarning') }} />
          </div>
        </div>

        {/* Admin Selection */}
        <FormField label={t('alfaAdmin.facultyMgmt.assignDeanLabel')} error={errors.superAdminId?.message} required>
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
              searchable
            />
          </div>
        </FormField>

        {/* No Admins Error */}
        {promotableAdmins.length === 0 && (
          <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200/50 dark:border-red-500/20 text-center">
            <div className="flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
              <p className="text-red-600 dark:text-red-400 text-sm">{t('alfaAdmin.facultyMgmt.assignDeanNoAdmins')}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || promotableAdmins.length === 0}>
            {mutation.isPending ? t('alfaAdmin.facultyMgmt.assigning') : t('alfaAdmin.facultyMgmt.assignDeanBtn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
