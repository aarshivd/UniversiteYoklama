'use client';

import { Search, Filter, X, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { AuditLogFilters as FilterType, ActivityType } from '../types';
import { ACTIVITY_TYPE_OPTIONS } from '../types';

interface AuditLogFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function AuditLogFilters({
  filters,
  onChange,
}: AuditLogFiltersProps) {
  const hasFilters =
    filters.activityType || filters.startDate || filters.endDate;

  const clearFilters = () => {
    onChange({
      search: filters.search,
      activityType: undefined,
      startDate: undefined,
      endDate: undefined,
      userId: undefined,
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="İşlem, varlık veya kullanıcı ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Activity Type */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">İşlem Tipi</label>
          <Select
            value={filters.activityType || ''}
            onChange={(val) =>
              onChange({ ...filters, activityType: (val as ActivityType) || undefined })
            }
            options={ACTIVITY_TYPE_OPTIONS}
          />
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="flex items-center gap-1 text-xs text-mtu-gray-400 mb-1">
              <Calendar className="w-3 h-3" />
              Başlangıç
            </label>
            <Input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value || undefined })
              }
            />
          </div>
          <div>
            <label className="text-xs text-mtu-gray-400 mb-1 block">Bitiş</label>
            <Input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value || undefined })
              }
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
