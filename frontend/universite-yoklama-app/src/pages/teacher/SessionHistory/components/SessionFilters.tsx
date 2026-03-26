'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { Filter } from 'lucide-react';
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
  const { t } = useTranslation();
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
          <span className="font-medium">{t('reports.filters')}</span>
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-mtu-gray-400 hover:text-mtu-orange-500 dark:hover:text-mtu-orange-400"
            aria-label={t('attendance.clearFilters')}
          >
            {t('common.clear')}
          </Button>
        )}
      </div>

      {/* Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Course Filter */}
        <Select
          options={[
            { value: '', label: t('attendance.allCourses') },
            ...courses.map(c => ({
              value: c.id.toString(),
              label: `${c.courseCode} - ${c.courseName}`,
            })),
          ]}
          value={filters.courseId?.toString() ?? ''}
          onChange={(val) => updateFilter('courseId', val ? Number.parseInt(String(val), 10) : null)}
          variant="glass-light"
          size="md"
          placeholder={t('attendance.allCourses')}
          clearable
          searchable
        />

        {/* Start Date */}
        <DatePicker
          value={parseDate(filters.startDate)}
          onChange={(date) => updateFilter('startDate', formatDate(date))}
          placeholder={t('attendance.startDate')}
          variant="glass-light"
          size="md"
          clearable
        />

        {/* End Date */}
        <DatePicker
          value={parseDate(filters.endDate)}
          onChange={(date) => updateFilter('endDate', formatDate(date))}
          placeholder={t('attendance.endDate')}
          variant="glass-light"
          size="md"
          clearable
        />

        {/* Session Type */}
        <Select
          options={[
            { value: 'all', label: t('teacher.allSessionTypes') },
            { value: 'Theoretical', label: t('teacher.theoretical') },
            { value: 'Practical', label: t('teacher.practical') },
            { value: 'Midterm', label: t('teacher.midtermExam') },
            { value: 'Final', label: t('teacher.finalExam') },
            { value: 'Makeup', label: t('teacher.makeupExam') },
          ]}
          value={filters.sessionType}
          onChange={(val) => updateFilter('sessionType', String(val) as SessionFiltersType['sessionType'])}
          variant="glass-light"
          size="md"
          placeholder={t('teacher.allSessionTypes')}
        />

        {/* Status */}
        <Select
          options={[
            { value: 'all', label: t('attendance.allStatuses') },
            { value: 'Completed', label: t('teacher.completed') },
            { value: 'Active', label: t('common.active') },
            { value: 'Cancelled', label: t('teacher.cancelled') },
          ]}
          value={filters.status}
          onChange={(val) => updateFilter('status', String(val) as SessionFiltersType['status'])}
          variant="glass-light"
          size="md"
          placeholder={t('attendance.allStatuses')}
        />
      </div>
    </div>
  );
}
