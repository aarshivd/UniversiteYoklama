'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT FILTERS COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { Search, Filter, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { DepartmentFilters as FilterType } from '../types';
import { STATUS_OPTIONS, defaultFilters } from '../types';

interface DepartmentFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function DepartmentFilters({
  filters,
  onChange,
}: DepartmentFiltersProps) {
  const hasFilters =
    filters.search !== '' || filters.isActive !== undefined;

  const clearFilters = () => {
    onChange(defaultFilters);
  };

  const handleStatusChange = (value: string) => {
    if (value === '') {
      onChange({ ...filters, isActive: undefined });
    } else if (value === 'active') {
      onChange({ ...filters, isActive: true });
    } else {
      onChange({ ...filters, isActive: false });
    }
  };

  const getCurrentStatusValue = () => {
    if (filters.isActive === undefined) return '';
    return filters.isActive ? 'active' : 'inactive';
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Bölüm adı veya kodu ile ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={getCurrentStatusValue()}
            onChange={(val) => {
              const stringValue = String(val);
              handleStatusChange(stringValue);
            }}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>
    </GlassCard>
  );
}
