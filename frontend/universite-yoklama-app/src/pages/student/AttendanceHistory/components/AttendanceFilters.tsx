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
  { value: 'Late', label: 'Geç Kaldı' },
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
    <GlassCard variant="light" padding="md">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-mtu-gray-400">
          <Filter className="w-4 h-4" />
          <span className="text-sm font-medium">Filtreler</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Course Filter */}
          <div>
            <label htmlFor="course-filter" className="block text-xs text-mtu-gray-400 mb-1.5">Ders</label>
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
            <label htmlFor="status-filter" className="block text-xs text-mtu-gray-400 mb-1.5">Durum</label>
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
            <label htmlFor="start-date-filter" className="block text-xs text-mtu-gray-400 mb-1.5">Başlangıç Tarihi</label>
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
            <label htmlFor="end-date-filter" className="block text-xs text-mtu-gray-400 mb-1.5">Bitiş Tarihi</label>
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
