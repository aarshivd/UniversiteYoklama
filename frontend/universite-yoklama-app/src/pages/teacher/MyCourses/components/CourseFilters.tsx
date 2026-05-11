'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { Search, X } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { CourseFilters as CourseFiltersType, CourseStatsSummary } from '../types';

interface CourseFiltersProps {
  readonly filters: CourseFiltersType;
  readonly summary: CourseStatsSummary;
  readonly onSearchChange: (query: string) => void;
  readonly onClearFilters: () => void;
}

export default function CourseFilters({
  filters,
  summary,
  onSearchChange,
  onClearFilters,
}: Readonly<CourseFiltersProps>) {
  const { t } = useTranslation();
  return (
    <div role="search" aria-label="Ders filtreleri">
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-turquoise-500"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder={t('admin.searchCourse')}
          value={filters.search}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(
            'w-full pl-10 pr-24 py-2.5 rounded-xl text-sm transition-all',
            'bg-mtu-navy-50/60 dark:bg-mtu-navy-800/40',
            'border border-mtu-navy-200/40 dark:border-white/10',
            'text-mtu-navy-900 dark:text-white',
            'placeholder:text-mtu-gray-400 dark:placeholder:text-mtu-gray-500',
            'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/30 focus:border-mtu-turquoise-400/50',
            'backdrop-blur-sm'
          )}
          aria-label="Ders ara"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {filters.search && (
            <button
              type="button"
              onClick={onClearFilters}
              className="p-0.5 rounded-full text-mtu-gray-400 hover:text-mtu-orange-500 hover:bg-mtu-orange-500/10 transition-all"
              aria-label="Aramayı temizle"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <Badge variant="info" size="xs">
            {summary.totalCourses} ders
          </Badge>
        </div>
      </div>
    </div>
  );
}

