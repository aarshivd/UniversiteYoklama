'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { TeacherFilters as FilterType } from '../types';
import { STATUS_OPTIONS } from '../types';

interface TeacherFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function TeacherFilters({
  filters,
  onChange,
}: TeacherFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  const handleStatusChange = (value: string | number) => {
    const strVal = typeof value === 'string' ? value : value.toString();
    let isActive: boolean | undefined;
    if (strVal === 'active') isActive = true;
    else if (strVal === 'inactive') isActive = false;
    else isActive = undefined;

    onChange({ ...filters, isActive });
  };

  const hasFilters = filters.isActive !== undefined;

  const clearFilters = () => {
    onChange({
      search: filters.search,
      isActive: undefined,
    });
  };

  const statusValue = filters.isActive === true
    ? 'active'
    : filters.isActive === false
    ? 'inactive'
    : 'all';

  return (
    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
      {/* Search */}
      <div className="relative flex-1 w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
        <Input
          value={filters.search}
          onChange={handleSearchChange}
          placeholder="Ad, soyad veya e-posta ile ara..."
          className="pl-10"
        />
      </div>

      {/* Status Filter */}
      <div className="w-full sm:w-40">
        <Select
          value={statusValue}
          onChange={handleStatusChange}
          options={STATUS_OPTIONS}
          aria-label="Durum filtresi"
        />
      </div>

      {/* Clear filters */}
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          className="text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
