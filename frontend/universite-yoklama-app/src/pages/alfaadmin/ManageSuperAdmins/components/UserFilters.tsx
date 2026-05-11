'use client';


import { Filter, Search } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyDetail } from '@/types/faculty.types';
import { defaultFilters, type AlfaUserFilters } from '../types';

interface UserFiltersProps {
  filters: AlfaUserFilters;
  onChange: (filters: AlfaUserFilters) => void;
  faculties: FacultyDetail[];
}

export default function UserFilters({ filters, onChange, faculties }: Readonly<UserFiltersProps>) {
  const { t } = useTranslation();
  const hasFilters = filters.role !== undefined || filters.facultyId !== undefined;

  const clearFilters = () => onChange({ ...defaultFilters, search: filters.search });

  const roleOptions = [
    { value: '', label: t('alfaAdmin.userManagement.filterAll') },
    { value: 'SuperAdmin', label: t('alfaAdmin.userManagement.roleDean') },
    { value: 'Admin', label: t('alfaAdmin.userManagement.roleAdmin') },
    { value: 'Teacher', label: t('alfaAdmin.userManagement.roleTeacher') },
  ];

  const facultyOptions = [
    { value: '', label: t('alfaAdmin.allFaculties') },
    ...faculties.map((f) => ({
      value: f.id.toString(),
      label: f.name || f.code || '—',
    })),
  ];

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">{t('alfaAdmin.userManagement.filtersTitle')}</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
          >
            {t('alfaAdmin.userManagement.clearFilters')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">{t('alfaAdmin.userManagement.searchLabel')}</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder={t('alfaAdmin.userManagement.searchPlaceholder')}
              className="pl-10"
            />
          </div>
        </div>

        {}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">{t('alfaAdmin.userManagement.roleLabel')}</label>
          <Select
            value={filters.role || ''}
            onChange={(val) => onChange({ ...filters, role: val === '' ? undefined : val as AlfaUserFilters['role'] })}
            options={roleOptions}
          />
        </div>

        {}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">{t('alfaAdmin.userManagement.facultyLabel')}</label>
          <Select
            value={filters.facultyId?.toString() || ''}
            onChange={(val) => onChange({ ...filters, facultyId: val === '' ? undefined : Number(val) })}
            options={facultyOptions}
            searchable
          />
        </div>

      </div>
    </GlassCard>
  );
}

