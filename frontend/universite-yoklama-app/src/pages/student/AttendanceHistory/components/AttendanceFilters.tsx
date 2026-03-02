'use client';

import { format } from 'date-fns';
import { Filter } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Select } from '@/components/atoms/Select';
import { DatePicker } from '@/components/atoms/DatePicker';
import { Button } from '@/components/atoms/Button';
import type { AttendanceHistoryFilter, AttendanceStatus } from '../types';

interface AttendanceFiltersProps {
  filter: AttendanceHistoryFilter;
  onChange: (filter: AttendanceHistoryFilter) => void;
  courses: { code: string; name: string }[];
}

const statusOptions = [
  { value: 'all', label: 'Tüm Durumlar' },
  { value: 'Present', label: 'Katıldı' },
  { value: 'Absent', label: 'Katılmadı' },
  { value: 'Excused', label: 'Mazeretli' },
];

export default function AttendanceFilters({ filter, onChange, courses }: Readonly<AttendanceFiltersProps>) {
  const courseOptions = [
    { value: '', label: 'Tüm Dersler' },
    ...courses.map(c => ({ value: c.code, label: `${c.code} - ${c.name}` })),
  ];

  const handleCourseChange = (value: string | number) => {
    const stringValue = String(value);
    onChange({ ...filter, courseCode: stringValue || undefined });
  };

  const handleStatusChange = (value: string | number) => {
    const stringValue = String(value);
    onChange({ ...filter, status: stringValue as AttendanceStatus | 'all' });
  };

  const handleStartDateChange = (date: Date | undefined) => {
    onChange({ ...filter, startDate: date ? format(date, 'yyyy-MM-dd') : undefined });
  };

  const handleEndDateChange = (date: Date | undefined) => {
    onChange({ ...filter, endDate: date ? format(date, 'yyyy-MM-dd') : undefined });
  };

  const handleReset = () => {
    onChange({ status: 'all' });
  };

  const hasActiveFilters = filter.courseCode || filter.status !== 'all' || filter.startDate || filter.endDate;

  return (
    <GlassCard variant="default" padding="none" className="overflow-hidden border border-mtu-navy-100/50 dark:border-white/10">
      {/* Header */}
      <div className="px-5 py-3 border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 flex items-center gap-3 bg-gradient-to-r from-mtu-turquoise-50/60 via-mtu-turquoise-50/20 to-transparent dark:from-mtu-turquoise-500/10 dark:via-transparent dark:to-transparent">
        <div className="p-1.5 rounded-lg bg-mtu-turquoise-500/15 border border-mtu-turquoise-400/20">
          <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <span className="text-sm font-semibold text-mtu-navy-900 dark:text-white">Filtreler</span>
      </div>

      <div className="p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Course Filter */}
          <div>
            <label htmlFor="course-filter" className="block text-xs font-medium text-mtu-navy-600 dark:text-mtu-gray-400 mb-1.5">Ders</label>
            <Select
              id="course-filter"
              value={filter.courseCode || ''}
              onChange={handleCourseChange}
              options={courseOptions}
              className="w-full"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label htmlFor="status-filter" className="block text-xs font-medium text-mtu-navy-600 dark:text-mtu-gray-400 mb-1.5">Durum</label>
            <Select
              id="status-filter"
              value={filter.status || 'all'}
              onChange={handleStatusChange}
              options={statusOptions}
              className="w-full"
            />
          </div>

          {/* Start Date */}
          <div>
            <label htmlFor="start-date-filter" className="block text-xs font-medium text-mtu-navy-600 dark:text-mtu-gray-400 mb-1.5">{'Başlangıç Tarihi'}</label>
            <DatePicker
              id="start-date-filter"
              value={filter.startDate ? new Date(filter.startDate) : undefined}
              onChange={handleStartDateChange}
              placeholder="Tarih seçin"
              className="w-full"
            />
          </div>

          {/* End Date */}
          <div>
            <label htmlFor="end-date-filter" className="block text-xs font-medium text-mtu-navy-600 dark:text-mtu-gray-400 mb-1.5">{'Bitiş Tarihi'}</label>
            <DatePicker
              id="end-date-filter"
              value={filter.endDate ? new Date(filter.endDate) : undefined}
              onChange={handleEndDateChange}
              placeholder="Tarih seçin"
              className="w-full"
            />
          </div>
        </div>

        {/* Reset Button */}
        {hasActiveFilters && (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Filtreleri Temizle
            </Button>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
