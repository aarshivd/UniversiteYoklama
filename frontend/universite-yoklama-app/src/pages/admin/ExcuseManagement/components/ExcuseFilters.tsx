'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { Search, X } from 'lucide-react';
import { format, parse } from 'date-fns';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { DatePicker } from '@/components/atoms/DatePicker';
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
  const { t } = useTranslation();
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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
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
            className="flex items-center gap-1.5 text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Status Filter */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('common.status')}</label>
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
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('courses.title')}</label>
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
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Başlangıç</label>
          <DatePicker
            value={filters.startDate ? parse(filters.startDate, 'yyyy-MM-dd', new Date()) : undefined}
            onChange={(date) => onChange({ ...filters, startDate: date ? format(date, 'yyyy-MM-dd') : undefined })}
            placeholder="gg.aa.yyyy"
            variant="glass"
            size="md"
            clearable
            floatingLabel={false}
          />
        </div>

        {/* End Date */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Bitiş</label>
          <DatePicker
            value={filters.endDate ? parse(filters.endDate, 'yyyy-MM-dd', new Date()) : undefined}
            onChange={(date) => onChange({ ...filters, endDate: date ? format(date, 'yyyy-MM-dd') : undefined })}
            placeholder="gg.aa.yyyy"
            variant="glass"
            size="md"
            clearable
            floatingLabel={false}
          />
        </div>
      </div>
    </div>
  );
}
