'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { RequestFilters as FilterType, DeviceChangeRequestStatus } from '../types';
import { STATUS_OPTIONS } from '../types';

interface RequestFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function RequestFilters({
  filters,
  onChange,
}: Readonly<RequestFiltersProps>) {
  const { t } = useTranslation();
  const hasFilters = filters.status || filters.departmentId;

  const clearFilters = () => {
  
    onChange({
      search: filters.search,
      status: undefined,
      departmentId: undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
          <Input
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Öğrenci adı, numara veya e-posta ile ara..."
            className="pl-10"
          />
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Status Filter */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('common.status')}</label>
          <Select
            value={filters.status || ''}
            onChange={(val) =>
              onChange({ ...filters, status: (val || undefined) as DeviceChangeRequestStatus | undefined })
            }
            options={STATUS_OPTIONS}
          />
        </div>
      </div>
    </div>
  );
}
