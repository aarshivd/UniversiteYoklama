'use client';



import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCog, Building2, BookOpen, Mail } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { alfaAdminApi, departmentsApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { getInitials } from '@/utils/formatters';
import { useTranslation } from '@/hooks/useTranslation';
import type { AlfaUnifiedUser } from '../types';
import { promoteToAdminSchema, type PromoteToAdminFormData } from '../types';

interface PromoteToAdminModalProps {
  user: AlfaUnifiedUser | null;
  onClose: () => void;
}

export default function PromoteToAdminModal({ user, onClose }: PromoteToAdminModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { setValue, watch, handleSubmit, formState: { errors } } = useForm<PromoteToAdminFormData>({
    resolver: zodResolver(promoteToAdminSchema),
  });

  const selectedDepartmentId = watch('departmentId');

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
    enabled: !!user,
  });

  const mutation = useMutation({
    mutationFn: (data: PromoteToAdminFormData) =>
      alfaAdminApi.promoteTeacherToAdmin(user!.id, data.departmentId),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'superadmins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'admins'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'teachers'] });
      queryClient.invalidateQueries({ queryKey: ['alfaadmin', 'promotable-admins'] });
      toast.success(t('alfaAdmin.userManagement.toastPromoteAdminSuccess', { name: `${user!.firstName} ${user!.lastName}` }));
      onClose();
    },
    onError: (error: any) => {

      toast.error(error?.response?.data?.message || t('alfaAdmin.userManagement.toastPromoteAdminError'));
    },
  });

  if (!user) return null;

  const departmentOptions = [
    { value: '', label: t('alfaAdmin.userManagement.departmentPlaceholder') },
    ...departments.map((d) => ({
      value: d.id.toString(),
      label: `${d.name}${d.facultyName ? ` (${d.facultyName})` : ''}`,
    })),
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title={t('alfaAdmin.userManagement.modalPromoteAdminTitle')} size="md">
      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        {}
        <div className="p-4 rounded-xl bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-linear-to-br from-mtu-turquoise-500 to-mtu-turquoise-700 flex items-center justify-center flex-shrink-0">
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
                <Badge variant="secondary" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {t('alfaAdmin.userManagement.roleTeacher')}
                </Badge>
                {user.departmentName && (
                  <Badge variant="info" size="sm">{user.departmentName}</Badge>
                )}
                {user.courseCount !== undefined && user.courseCount > 0 && (
                  <Badge variant="warning" size="sm">{t('alfaAdmin.userManagement.coursesShort', { count: String(user.courseCount) })}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {}
        <div className="p-4 rounded-xl bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <div className="flex items-start gap-3">
            <UserCog className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400 flex-shrink-0 mt-0.5" />
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
              {t('alfaAdmin.userManagement.modalPromoteAdminBanner1')} <strong className="text-mtu-navy-900 dark:text-white">{t('alfaAdmin.userManagement.modalPromoteAdminBannerEmphasis')}</strong> {t('alfaAdmin.userManagement.modalPromoteAdminBanner2')}
            </p>
          </div>
        </div>

        {}
        <FormField label={t('alfaAdmin.userManagement.targetDepartment')} error={errors.departmentId?.message} required>
          <div className="relative">
            <Building2 className="w-4 h-4 text-mtu-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <Select
              value={selectedDepartmentId?.toString() || ''}
              onChange={(val) => {

                const stringVal = String(val);
                setValue('departmentId', stringVal ? Number.parseInt(stringVal, 10) : 0);
              }}
              options={departmentOptions}
              searchable
              className="pl-10"
            />
          </div>
        </FormField>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || departments.length === 0}>
            {mutation.isPending ? t('alfaAdmin.userManagement.assigning') : t('alfaAdmin.userManagement.assignAdvisorBtn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

