'use client';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { CourseFilters as CourseFiltersType, FilterStatus, CourseStatsSummary } from '../types';
import { filterStatusConfig } from '../types';

interface CourseFiltersProps {
  readonly filters: CourseFiltersType;
  readonly summary: CourseStatsSummary;
  readonly onSearchChange: (query: string) => void;
  readonly onStatusChange: (status: FilterStatus) => void;
  readonly onClearFilters: () => void;
}

export default function CourseFilters({
  filters,
  summary,
  onSearchChange,
  onStatusChange,
  onClearFilters,
}: Readonly<CourseFiltersProps>) {
  const hasActiveFilters = filters.search || filters.status !== 'all' || filters.courseType !== 'all';

  const statusOptions: { value: FilterStatus; count: number }[] = [
    { value: 'all', count: summary.totalCourses },
    { value: 'active', count: summary.activeCourses },
    { value: 'risk', count: summary.coursesWithRisk },
  ];

  return (
    <div className="space-y-4" role="search" aria-label="Ders filtreleri">
      {/* Search */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400"
          aria-hidden="true"
        />
        <Input
          type="text"
          placeholder="Ders adı veya kodu ile ara..."
          value={filters.search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-mtu-gray-500"
          aria-label="Ders ara"
        />
        {filters.search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-mtu-gray-400 hover:text-white transition-colors"
            aria-label="Aramayı temizle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Status Filters */}
      <fieldset className="flex items-center gap-2 flex-wrap border-0 p-0 m-0">
        <legend className="sr-only">Durum filtreleri</legend>
        <Filter className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
        {statusOptions.map((option) => {
          const config = filterStatusConfig[option.value];
          const isActive = filters.status === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onStatusChange(option.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                isActive
                  ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400 border border-mtu-turquoise-500/30'
                  : 'bg-white/5 text-mtu-gray-400 border border-white/10 hover:bg-white/10'
              )}
              aria-current={isActive ? 'true' : undefined}
              aria-label={`${config.label} filtresi (${option.count} ders)${isActive ? ' - seçili' : ''}`}
            >
              {config.label}
              <Badge
                variant={isActive ? 'info' : 'default'}
                size="xs"
                className={cn(!isActive && 'bg-white/10')}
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
            onClick={onClearFilters}
            className="text-mtu-gray-400 hover:text-red-400"
            aria-label="Tüm filtreleri temizle"
          >
            <X className="w-4 h-4 mr-1" aria-hidden="true" />
            Temizle
          </Button>
        )}
      </fieldset>
    </div>
  );
}
