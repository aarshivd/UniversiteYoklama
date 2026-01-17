'use client';

import { Filter, X, ArrowUpDown } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { ReportFilters as FilterType } from '../types';
import type { Department } from '@/types/faculty.types';

interface ReportFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
  departments: Department[];
}

const SORT_OPTIONS = [
  { value: 'attendance-desc', label: 'Katılım (Yüksek → Düşük)' },
  { value: 'attendance-asc', label: 'Katılım (Düşük → Yüksek)' },
  { value: 'students-desc', label: 'Öğrenci Sayısı (Yüksek → Düşük)' },
  { value: 'students-asc', label: 'Öğrenci Sayısı (Düşük → Yüksek)' },
  { value: 'risk-desc', label: 'Riskli Öğrenci (Yüksek → Düşük)' },
  { value: 'risk-asc', label: 'Riskli Öğrenci (Düşük → Yüksek)' },
];

export default function ReportFilters({
  filters,
  onChange,
  departments,
}: ReportFiltersProps) {
  const hasFilters = filters.departmentId !== undefined;

  const departmentOptions = [
    { value: '', label: 'Tüm Bölümler' },
    ...departments.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  const currentSortValue = `${filters.sortBy || 'attendance'}-${filters.sortOrder || 'desc'}`;

  const handleSortChange = (value: string) => {
    const [sortBy, sortOrder] = value.split('-') as [FilterType['sortBy'], FilterType['sortOrder']];
    onChange({ ...filters, sortBy, sortOrder });
  };

  const clearFilters = () => {
    onChange({
      departmentId: undefined,
      dateRange: 'all',
      sortBy: 'attendance',
      sortOrder: 'desc',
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
        {/* Department */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Bölüm</label>
          <Select
            value={filters.departmentId?.toString() || ''}
            onChange={(val) =>
              onChange({
                ...filters,
                departmentId: val ? parseInt(val, 10) : undefined,
              })
            }
            options={departmentOptions}
          />
        </div>

        {/* Sort */}
        <div>
          <label className="flex items-center gap-1 text-xs text-mtu-gray-400 mb-1">
            <ArrowUpDown className="w-3 h-3" />
            Sıralama
          </label>
          <Select
            value={currentSortValue}
            onChange={handleSortChange}
            options={SORT_OPTIONS}
          />
        </div>
      </div>
    </GlassCard>
  );
}
