'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY FILTERS — Dual-theme glassmorphism
// ═══════════════════════════════════════════════════════════════════════════════

import { Search, Filter, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { useTranslation } from '@/hooks/useTranslation';
import type { FacultyFilters as FilterType } from '../types';

interface FacultyFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function FacultyFilters({ filters, onChange }: FacultyFiltersProps) {
  const { t } = useTranslation();
  const hasFilters = filters.hasDean !== undefined;

  const DEAN_OPTIONS = [
    { value: '', label: t('alfaAdmin.facultyMgmt.deanStatusAll') },
    { value: 'true', label: t('alfaAdmin.facultyMgmt.deanStatusHas') },
    { value: 'false', label: t('alfaAdmin.facultyMgmt.deanStatusNone') },
  ];

  const clearFilters = () => {
    onChange({ search: filters.search, hasDean: undefined });
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">{t('alfaAdmin.facultyMgmt.filtersTitle')}</span>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white">
            {t('alfaAdmin.facultyMgmt.clearFilters')}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">{t('alfaAdmin.facultyMgmt.searchLabel')}</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder={t('alfaAdmin.facultyMgmt.searchPlaceholder')}
              className="pl-10"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">{t('alfaAdmin.facultyMgmt.deanStatusLabel')}</label>
          <Select
            value={filters.hasDean === undefined ? '' : filters.hasDean.toString()}
            onChange={(val) => onChange({ ...filters, hasDean: val === '' ? undefined : val === 'true' })}
            options={DEAN_OPTIONS}
          />
        </div>
      </div>
    </GlassCard>
  );
}
