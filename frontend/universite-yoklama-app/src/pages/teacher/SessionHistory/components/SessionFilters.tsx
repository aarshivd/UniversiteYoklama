'use client';

import { Filter, X, Calendar, BookOpen, ChevronDown } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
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

  return (
    <div className="space-y-4">
      {/* Filter Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-mtu-gray-300">
          <Filter className="w-4 h-4" aria-hidden="true" />
          <span className="font-medium">Filtreler</span>
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-mtu-gray-400 hover:text-red-400"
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
        <div className="relative">
          <select
            value={filters.courseId || ''}
            onChange={(e) => updateFilter('courseId', e.target.value ? Number.parseInt(e.target.value, 10) : null)}
            className="w-full h-10 px-3 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            aria-label="Ders filtresi"
          >
            <option value="" className="bg-mtu-navy-800">Tüm Dersler</option>
            {courses.map(course => (
              <option key={course.id} value={course.id} className="bg-mtu-navy-800">
                {course.courseCode} - {course.courseName}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
        </div>

        {/* Start Date */}
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
          <input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => updateFilter('startDate', e.target.value || null)}
            className="w-full h-10 px-3 pl-10 rounded-lg bg-white/5 border border-white/10 text-white text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            placeholder="Başlangıç"
            aria-label="Başlangıç tarihi"
          />
        </div>

        {/* End Date */}
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
          <input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => updateFilter('endDate', e.target.value || null)}
            className="w-full h-10 px-3 pl-10 rounded-lg bg-white/5 border border-white/10 text-white text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            placeholder="Bitiş"
            aria-label="Bitiş tarihi"
          />
        </div>

        {/* Session Type */}
        <div className="relative">
          <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
          <select
            value={filters.sessionType}
            onChange={(e) => updateFilter('sessionType', e.target.value as SessionFiltersType['sessionType'])}
            className="w-full h-10 px-3 pl-10 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            aria-label="Oturum tipi filtresi"
          >
            <option value="all" className="bg-mtu-navy-800">Tüm Tipler</option>
            <option value="Theoretical" className="bg-mtu-navy-800">Teorik</option>
            <option value="Practical" className="bg-mtu-navy-800">Uygulama</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
        </div>

        {/* Status */}
        <div className="relative">
          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value as SessionFiltersType['status'])}
            className="w-full h-10 px-3 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            aria-label="Durum filtresi"
          >
            <option value="all" className="bg-mtu-navy-800">Tüm Durumlar</option>
            <option value="Completed" className="bg-mtu-navy-800">Tamamlandı</option>
            <option value="Active" className="bg-mtu-navy-800">Aktif</option>
            <option value="Cancelled" className="bg-mtu-navy-800">İptal</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
