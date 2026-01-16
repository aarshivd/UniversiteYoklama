'use client';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { CourseFilters as CourseFiltersType, FilterStatus, CourseStatsSummary } from '../types';
import { filterStatusConfig } from '../types';

interface CourseFiltersProps {
  filters: CourseFiltersType;
  summary: CourseStatsSummary;
  onSearchChange: (query: string) => void;
  onStatusChange: (status: FilterStatus) => void;
  onClearFilters: () => void;
}

export default function CourseFilters({
  filters,
  summary,
  onSearchChange,
  onStatusChange,
  onClearFilters,
}: CourseFiltersProps) {
  const hasActiveFilters = filters.search || filters.status !== 'all' || filters.courseType !== 'all';

  const statusOptions: { value: FilterStatus; count: number }[] = [
    { value: 'all', count: summary.totalCourses },
    { value: 'active', count: summary.activeCourses },
    { value: 'risk', count: summary.coursesWithRisk },
  ];

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400" />
        <Input
          type="text"
          placeholder="Ders adı veya kodu ile ara..."
          value={filters.search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-mtu-gray-500"
        />
        {filters.search && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-mtu-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Status Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-mtu-gray-400" />
        {statusOptions.map(option => {
          const config = filterStatusConfig[option.value];
          const isActive = filters.status === option.value;

          return (
            <button
              key={option.value}
              onClick={() => onStatusChange(option.value)}
              className={`
                px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2
                ${isActive
                  ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400 border border-mtu-turquoise-500/30'
                  : 'bg-white/5 text-mtu-gray-400 border border-white/10 hover:bg-white/10'
                }
              `}
            >
              {config.label}
              <Badge
                variant={isActive ? 'info' : 'soft'}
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
            onClick={onClearFilters}
            className="text-mtu-gray-400 hover:text-red-400"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>
    </div>
  );
}
