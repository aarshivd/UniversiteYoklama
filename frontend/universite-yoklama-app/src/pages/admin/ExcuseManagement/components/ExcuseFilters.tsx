'use client';

import { Search, X, Filter, Calendar } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { ExcuseFilters as FilterType } from '../types';
import { STATUS_OPTIONS } from '../types';

interface ExcuseFiltersProps {
  filters: FilterType;
  courses: { id: number; courseCode: string; courseName: string }[];
  onChange: (filters: FilterType) => void;
}

export default function ExcuseFilters({
  filters,
  courses,
  onChange,
}: ExcuseFiltersProps) {
  const hasFilters =
    filters.status || filters.courseId || filters.startDate || filters.endDate;

  const clearFilters = () => {
    onChange({
      search: filters.search,
      status: undefined,
      courseId: undefined,
      startDate: undefined,
      endDate: undefined,
    });
  };

  const courseOptions = [
    { value: '', label: 'Tüm Dersler' },
    ...courses.map((c) => ({
      value: c.id.toString(),
      label: `${c.courseCode} - ${c.courseName}`,
    })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Öğrenci adı, numara veya ders ile ara..."
            className="pl-10"
          />
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-mtu-gray-400 hover:text-white"
          >
            <Filter className="w-4 h-4 mr-1" />
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Status Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={filters.status || ''}
            onChange={(val) =>
              onChange({ ...filters, status: val as any || undefined })
            }
            options={STATUS_OPTIONS}
          />
        </div>

        {/* Course Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ders</label>
          <Select
            value={filters.courseId?.toString() || ''}
            onChange={(val) => {
              const parsed = typeof val === 'number' ? val : (val ? parseInt(val, 10) : undefined);
              onChange({ ...filters, courseId: parsed && !Number.isNaN(parsed) ? parsed : undefined });
            }}
            options={courseOptions}
          />
        </div>

        {/* Start Date */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Başlangıç
          </label>
          <Input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value || undefined })}
          />
        </div>

        {/* End Date */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Bitiş
          </label>
          <Input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value || undefined })}
          />
        </div>
      </div>
    </div>
  );
}
