'use client';

import { Filter, X } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { DatePicker } from '@/components/atoms/DatePicker';
import type { Course } from '@/types/course.types';
import type { SessionFilters as SessionFiltersType } from '../types';

interface SessionFiltersProps {
  readonly filters: SessionFiltersType;
  readonly onFiltersChange: (filters: SessionFiltersType) => void;
  readonly onReset: () => void;
  readonly courses: readonly Course[];
}

export default function SessionFilters({
  filters,
  onFiltersChange,
  onReset,
  courses,
}: SessionFiltersProps) {
  const hasActiveFilters =
    filters.courseId !== null ||
    filters.startDate !== null ||
    filters.endDate !== null ||
    filters.sessionType !== 'all' ||
    filters.status !== 'all';

  const updateFilter = <K extends keyof SessionFiltersType>(
    key: K,
    value: SessionFiltersType[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  // String ↔ Date helpers
  const parseDate = (str: string | null): Date | undefined =>
    str ? new Date(str + 'T00:00:00') : undefined;

  const formatDate = (date: Date | undefined): string | null =>
    date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      : null;

  return (
    <div className="space-y-4">
      {/* Filter Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-mtu-navy-600 dark:text-mtu-navy-300">
          <Filter className="w-4 h-4" aria-hidden="true" />
          <span className="font-medium">Filtreler</span>
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-mtu-gray-400 hover:text-mtu-orange-500 dark:hover:text-mtu-orange-400"
            aria-label="Filtreleri temizle"
          >
            <X className="w-4 h-4 mr-1" aria-hidden="true" />
            Temizle
          </Button>
        )}
      </div>

      {/* Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Course Filter */}
        <Select
          options={[
            { value: '', label: 'Tüm Dersler' },
            ...courses.map(c => ({
              value: c.id.toString(),
              label: `${c.courseCode} - ${c.courseName}`,
            })),
          ]}
          value={filters.courseId?.toString() ?? ''}
          onChange={(val) => updateFilter('courseId', val ? Number.parseInt(String(val), 10) : null)}
          variant="glass-light"
          size="md"
          placeholder="Tüm Dersler"
          clearable
          searchable
        />

        {/* Start Date */}
        <DatePicker
          value={parseDate(filters.startDate)}
          onChange={(date) => updateFilter('startDate', formatDate(date))}
          placeholder="Başlangıç tarihi"
          variant="glass-light"
          size="md"
          clearable
        />

        {/* End Date */}
        <DatePicker
          value={parseDate(filters.endDate)}
          onChange={(date) => updateFilter('endDate', formatDate(date))}
          placeholder="Bitiş tarihi"
          variant="glass-light"
          size="md"
          clearable
        />

        {/* Session Type */}
        <Select
          options={[
            { value: 'all', label: 'Tüm Tipler' },
            { value: 'Theoretical', label: 'Teorik' },
            { value: 'Practical', label: 'Uygulama' },
          ]}
          value={filters.sessionType}
          onChange={(val) => updateFilter('sessionType', String(val) as SessionFiltersType['sessionType'])}
          variant="glass-light"
          size="md"
          placeholder="Tüm Tipler"
        />

        {/* Status */}
        <Select
          options={[
            { value: 'all', label: 'Tüm Durumlar' },
            { value: 'Completed', label: 'Tamamlandı' },
            { value: 'Active', label: 'Aktif' },
            { value: 'Cancelled', label: 'İptal' },
          ]}
          value={filters.status}
          onChange={(val) => updateFilter('status', String(val) as SessionFiltersType['status'])}
          variant="glass-light"
          size="md"
          placeholder="Tüm Durumlar"
        />
      </div>
    </div>
  );
}
