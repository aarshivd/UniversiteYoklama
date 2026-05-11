'use client';



import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, Building, Shield, Mail } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyDetail } from '@/types/faculty.types';
import type { AlfaUnifiedUser } from '../types';
import { reassignDeanSchema, type ReassignDeanFormData } from '../types';

interface ReassignDeanModalProps {
  user: AlfaUnifiedUser | null;
  facultiesWithoutDean: FacultyDetail[];
  onClose: () => void;
}

export default function ReassignDeanModal({ user, facultiesWithoutDean, onClose }: ReassignDeanModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { setValue, watch, handleSubmit, formState: { errors } } = useForm<ReassignDeanFormData>({
    resolver: zodResolver(reassignDeanSchema),
  });

  const selectedFacultyId = watch('newFacultyId');

  const mutation = useMutation({
    mutationFn: (data: ReassignDeanFormData) =>
      alfaAdminApi.reassignDean(user!.id, data.newFacultyId),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'faculties'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success(t('alfaAdmin.userManagement.toastReassignSuccess', { name: `${user!.firstName} ${user!.lastName}` }));
      onClose();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || t('alfaAdmin.userManagement.toastReassignError'));
    },
  });

  if (!user) return null;

  const facultyOptions = [
    { value: '', label: t('alfaAdmin.userManagement.targetFacultyPlaceholder') },
    ...facultiesWithoutDean.map((f) => ({
      value: f.id.toString(),
      label: f.name,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title={t('alfaAdmin.userManagement.modalReassignDeanTitle')} size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        {}
        <div className="p-4 rounded-xl bg-mtu-gold-50/50 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-linear-to-br from-mtu-gold-500 to-mtu-gold-700 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg font-bold">
                {getInitials(`${user.firstName} ${user.lastName}`)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">{user.firstName} {user.lastName}</h4>
              <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm mt-0.5">
                <Mail className="w-3 h-3" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="warning" size="sm">
                  <Shield className="w-3 h-3 mr-1" />
                  {t('alfaAdmin.userManagement.roleDean')}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {}
        {user.facultyName && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-3">{t('alfaAdmin.userManagement.currentFaculty')}</h4>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                <Building className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <p className="text-mtu-navy-900 dark:text-white">{user.facultyName}</p>
            </div>
          </GlassCard>
        )}

        {}
        <div className="p-4 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="flex items-start gap-3">
            <ArrowRightLeft className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
              {t('alfaAdmin.userManagement.modalReassignDeanBanner1')}
              <strong className="text-mtu-navy-900 dark:text-white"> {t('alfaAdmin.userManagement.modalReassignDeanBannerEmphasis')} </strong>
              {t('alfaAdmin.userManagement.modalReassignDeanBanner2')}
            </p>
          </div>
        </div>

        {}
        <FormField label={t('alfaAdmin.userManagement.newFaculty')} error={errors.newFacultyId?.message} required>
          <div className="relative">
            <Building className="w-4 h-4 text-mtu-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <Select
              value={selectedFacultyId?.toString() || ''}
              onChange={(val) => {

                const stringVal = String(val);
                setValue('newFacultyId', stringVal ? Number.parseInt(stringVal, 10) : 0);
              }}
              options={facultyOptions}
              searchable
              className="pl-10"
            />
          </div>
        </FormField>

        {}
        {facultiesWithoutDean.length === 0 && (
          <div className="p-4 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
            <div className="flex items-start gap-3">
              <Building className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium mb-1">{t('alfaAdmin.userManagement.noAvailableFaculty')}</h4>
                <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                  {t('alfaAdmin.userManagement.noAvailableFacultyDesc')}
                </p>
              </div>
            </div>
          </div>
        )}

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || facultiesWithoutDean.length === 0}>
            {mutation.isPending ? t('alfaAdmin.userManagement.assigning') : t('alfaAdmin.userManagement.changeFacultyBtn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

