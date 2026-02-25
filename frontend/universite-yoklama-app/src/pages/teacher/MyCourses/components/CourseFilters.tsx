'use client';

import { Search, Filter, X } from 'lucide-react';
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
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-turquoise-500"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Ders adı veya kodu ile ara..."
          value={filters.search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(
            'w-full pl-10 pr-10 py-2.5 rounded-xl text-sm transition-all',
            'bg-mtu-navy-50/60 dark:bg-mtu-navy-800/40',
            'border border-mtu-navy-200/40 dark:border-white/10',
            'text-mtu-navy-900 dark:text-white',
            'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
            'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/30 focus:border-mtu-turquoise-400/50',
            'backdrop-blur-sm'
          )}
          aria-label="Ders ara"
        />
        {filters.search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-mtu-gray-400 hover:text-mtu-orange-500 hover:bg-mtu-orange-500/10 transition-all"
            aria-label="Aramayı temizle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Status Filters */}
      <fieldset className="flex items-center gap-2 flex-wrap border-0 p-0 m-0">
        <legend className="sr-only">Durum filtreleri</legend>
        <Filter className="w-4 h-4 text-mtu-navy-400 dark:text-mtu-gray-500" aria-hidden="true" />
        {statusOptions.map((option) => {
          const config = filterStatusConfig[option.value];
          const isActive = filters.status === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onStatusChange(option.value)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 border',
                isActive
                  ? `${config.activeBg} ${config.color} ${config.activeBorder}`
                  : 'bg-white/50 dark:bg-white/5 text-mtu-gray-500 dark:text-mtu-gray-400 border-mtu-navy-100/40 dark:border-white/8 hover:bg-mtu-navy-50 dark:hover:bg-white/8'
              )}
              aria-current={isActive ? 'true' : undefined}
              aria-label={`${config.label} filtresi (${option.count} ders)${isActive ? ' - seçili' : ''}`}
            >
              {option.value === 'active' && isActive && (
                <span className="w-2 h-2 rounded-full bg-mtu-turquoise-500 animate-pulse" />
              )}
              {option.value === 'risk' && isActive && (
                <span className="w-2 h-2 rounded-full bg-mtu-orange-500" />
              )}
              {config.label}
              <Badge
                variant={isActive ? (option.value === 'risk' ? 'warning' : 'info') : 'default'}
                size="xs"
              >
                {option.count}
              </Badge>
            </button>
          );
        })}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-mtu-gray-400 hover:text-mtu-orange-500 hover:bg-mtu-orange-500/10 transition-all flex items-center gap-1"
            aria-label="Tüm filtreleri temizle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            Temizle
          </button>
        )}
      </fieldset>
    </div>
  );
}
