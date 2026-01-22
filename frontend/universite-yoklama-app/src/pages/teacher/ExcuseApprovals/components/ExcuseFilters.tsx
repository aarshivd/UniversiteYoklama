'use client';

import { useState, useCallback, useMemo } from 'react';
import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Select, type SelectOption } from '@/components/atoms/Select';
import { DatePicker } from '@/components/atoms/DatePicker';
import type { Course } from '@/types/course.types';
import type { ExcuseFilters as ExcuseFiltersType, ExcuseStatus, ExcuseStatsSummary } from '../types';
import { statusConfig } from '../types';

interface ExcuseFiltersProps {
  filters: ExcuseFiltersType;
  onFiltersChange: (filters: ExcuseFiltersType) => void;
  onStatusChange: (status: ExcuseStatus | 'all') => void;
  onSearchChange: (query: string) => void;
  onReset: () => void;
  courses: Course[];
  stats: ExcuseStatsSummary;
}

export default function ExcuseFilters({
  filters,
  onFiltersChange,
  onStatusChange,
  onSearchChange,
  onReset,
  courses,
  stats,
}: ExcuseFiltersProps) {
  const [dateError, setDateError] = useState<string | null>(null);

  // Convert courses to SelectOption format
  const courseOptions = useMemo<SelectOption[]>(() => [
    { value: '', label: 'Tüm Dersler' },
    ...courses.map(course => ({
      value: course.id,
      label: course.courseCode,
    })),
  ], [courses]);

  // Convert string date to Date object
  const parseDate = useCallback((dateStr: string | null): Date | undefined => {
    if (!dateStr) return undefined;
    return new Date(dateStr);
  }, []);

  // Convert Date object to string (YYYY-MM-DD format)
  const formatDateToString = useCallback((date: Date | undefined): string | null => {
    if (!date) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const validateDates = useCallback((from: Date | undefined, to: Date | undefined): boolean => {
    if (from && to) {
      if (from > to) {
        setDateError('Başlangıç tarihi bitiş tarihinden sonra olamaz');
        return false;
      }
    }
    setDateError(null);
    return true;
  }, []);

  const hasActiveFilters =
    filters.status !== 'Pending' ||
    filters.courseId !== null ||
    filters.search ||
    filters.dateFrom ||
    filters.dateTo;

  const statusOptions: { value: ExcuseStatus | 'all'; count: number }[] = [
    { value: 'Pending', count: stats.pending },
    { value: 'all', count: stats.totalExcuses },
    { value: 'Approved', count: stats.approved },
    { value: 'Rejected', count: stats.rejected },
  ];

  // Handle course selection
  const handleCourseChange = useCallback((value: string | number) => {
    onFiltersChange({
      ...filters,
      courseId: value === '' ? null : Number(value),
    });
  }, [filters, onFiltersChange]);

  // Handle date from change
  const handleDateFromChange = useCallback((date: Date | undefined) => {
    const toDate = parseDate(filters.dateTo);
    if (validateDates(date, toDate)) {
      onFiltersChange({
        ...filters,
        dateFrom: formatDateToString(date),
      });
    }
  }, [filters, onFiltersChange, parseDate, formatDateToString, validateDates]);

  // Handle date to change
  const handleDateToChange = useCallback((date: Date | undefined) => {
    const fromDate = parseDate(filters.dateFrom);
    if (validateDates(fromDate, date)) {
      onFiltersChange({
        ...filters,
        dateTo: formatDateToString(date),
      });
    }
  }, [filters, onFiltersChange, parseDate, formatDateToString, validateDates]);

  return (
    <div className="space-y-4">
      {/* Status Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-mtu-gray-400" />
        {statusOptions.map(option => {
          const isActive = filters.status === option.value;
          const config = option.value !== 'all' ? statusConfig[option.value] : null;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onStatusChange(option.value)}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2
                ${isActive
                  ? config
                    ? `${config.bgColor} ${config.color} border ${config.borderColor}`
                    : 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400 border border-mtu-turquoise-500/30'
                  : 'bg-white/5 text-mtu-gray-400 border border-white/10 hover:bg-white/10'
                }
              `}
            >
              {option.value === 'all' ? 'Tümü' : config?.label}
              <Badge
                variant={isActive ? 'info' : 'default'}
                size="xs"
                className={isActive ? '' : 'bg-white/10'}
              >
                {option.count}
              </Badge>
            </button>
          );
        })}

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-mtu-gray-400 hover:text-red-400"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      {/* Search and Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 z-10" />
          <Input
            type="text"
            placeholder="İsim, numara veya açıklama..."
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-10 bg-white/5 border-white/10 text-white placeholder:text-mtu-gray-500"
          />
        </div>

        {/* Course Filter */}
        <Select
          options={courseOptions}
          value={filters.courseId ?? ''}
          onChange={handleCourseChange}
          placeholder="Tüm Dersler"
          variant="glass"
          size="md"
        />

        {/* Date From */}
        <DatePicker
          value={parseDate(filters.dateFrom)}
          onChange={handleDateFromChange}
          placeholder="Başlangıç tarihi"
          maxDate={parseDate(filters.dateTo)}
          variant="glass"
          size="md"
          clearable
        />

        {/* Date To */}
        <DatePicker
          value={parseDate(filters.dateTo)}
          onChange={handleDateToChange}
          placeholder="Bitiş tarihi"
          minDate={parseDate(filters.dateFrom)}
          variant="glass"
          size="md"
          clearable
        />
      </div>

      {/* Date Error */}
      {dateError && (
        <p className="text-xs text-red-400 mt-1">{dateError}</p>
      )}
    </div>
  );
}
