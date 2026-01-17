'use client';

import { Search, Filter, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { FacultyFilters as FilterType } from '../types';

interface FacultyFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

const DEAN_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'true', label: 'Dekanı Var' },
  { value: 'false', label: 'Dekanı Yok' },
];

export default function FacultyFilters({ filters, onChange }: FacultyFiltersProps) {
  const hasFilters = filters.hasDean !== undefined;

  const clearFilters = () => {
    onChange({ search: filters.search, hasDean: undefined });
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-mtu-turquoise-400" />
        <span className="text-sm font-medium text-white">Filtreler</span>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto text-mtu-gray-400 hover:text-white">
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Fakülte adı veya kod ara..."
              className="pl-10"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Dekan Durumu</label>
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
