'use client';

import { Search, Filter, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { TeacherFilters as FilterType } from '../types';
import type { Department } from '@/types/faculty.types';

interface TeacherFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
  departments: Department[];
}

export default function TeacherFilters({
  filters,
  onChange,
  departments,
}: TeacherFiltersProps) {
  const hasFilters = filters.departmentId !== undefined;

  const departmentOptions = [
    { value: '', label: 'Tüm Bölümler' },
    ...departments.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  const clearFilters = () => {
    onChange({
      search: filters.search,
      departmentId: undefined,
    });
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-mtu-turquoise-400" />
        <span className="text-sm font-medium text-white">Filtreler</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-400 hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Search */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="İsim veya e-posta ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Department */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Bölüm</label>
          <Select
            value={filters.departmentId?.toString() || ''}
            onChange={(val) => {
              const stringVal = String(val);
              onChange({
                ...filters,
                departmentId: stringVal ? Number.parseInt(stringVal, 10) : undefined,
              });
            }}
            options={departmentOptions}
          />
        </div>
      </div>
    </GlassCard>
  );
}
