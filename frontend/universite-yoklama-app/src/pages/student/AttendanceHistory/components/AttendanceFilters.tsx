'use client';

import { Filter, Calendar, BookOpen } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Select } from '@/components/atoms/Select';
import { DatePicker } from '@/components/atoms/DatePicker';
import { Button } from '@/components/atoms/Button';
import type { AttendanceHistoryFilter, AttendanceStatus } from '../types';

interface AttendanceFiltersProps {
  filter: AttendanceHistoryFilter;
  onChange: (filter: AttendanceHistoryFilter) => void;
  courses: { id: number; name: string; code: string }[];
}

const statusOptions = [
  { value: 'all', label: 'T\u00fcm Durumlar' },
  { value: 'Present', label: 'Kat\u0131l\u0131nd\u0131' },
  { value: 'Absent', label: 'Kat\u0131l\u0131nmad\u0131' },
  { value: 'Late', label: 'Ge\u00e7 Kal\u0131nd\u0131' },
  { value: 'Excused', label: 'Mazeretli' },
];

export default function AttendanceFilters({ filter, onChange, courses }: AttendanceFiltersProps) {
  const courseOptions = [
    { value: '', label: 'T\u00fcm Dersler' },
    ...courses.map(c => ({ value: c.id.toString(), label: `${c.code} - ${c.name}` })),
  ];

  const handleCourseChange = (value: string) => {
    onChange({ ...filter, courseId: value ? parseInt(value) : undefined });
  };

  const handleStatusChange = (value: string) => {
    onChange({ ...filter, status: value as AttendanceStatus | 'all' });
  };

  const handleStartDateChange = (date: Date | null) => {
    onChange({ ...filter, startDate: date ? date.toISOString().split('T')[0] : undefined });
  };

  const handleEndDateChange = (date: Date | null) => {
    onChange({ ...filter, endDate: date ? date.toISOString().split('T')[0] : undefined });
  };

  const handleReset = () => {
    onChange({ status: 'all' });
  };

  const hasActiveFilters = filter.courseId || filter.status !== 'all' || filter.startDate || filter.endDate;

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
            <label className="block text-xs text-mtu-gray-400 mb-1.5">Ders</label>
            <Select
              value={filter.courseId?.toString() || ''}
              onChange={(e) => handleCourseChange(e.target.value)}
              options={courseOptions}
              className="w-full"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs text-mtu-gray-400 mb-1.5">Durum</label>
            <Select
              value={filter.status || 'all'}
              onChange={(e) => handleStatusChange(e.target.value)}
              options={statusOptions}
              className="w-full"
            />
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-xs text-mtu-gray-400 mb-1.5">Ba\u015flang\u0131\u00e7 Tarihi</label>
            <DatePicker
              value={filter.startDate ? new Date(filter.startDate) : null}
              onChange={handleStartDateChange}
              placeholder="Tarih se\u00e7in"
              className="w-full"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-xs text-mtu-gray-400 mb-1.5">Biti\u015f Tarihi</label>
            <DatePicker
              value={filter.endDate ? new Date(filter.endDate) : null}
              onChange={handleEndDateChange}
              placeholder="Tarih se\u00e7in"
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
