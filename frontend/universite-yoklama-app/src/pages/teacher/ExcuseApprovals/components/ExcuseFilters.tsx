'use client';

import { Search, Filter, X, Calendar, ChevronDown } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            type="text"
            placeholder="İsim, numara veya açıklama..."
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-10 bg-white/5 border-white/10 text-white placeholder:text-mtu-gray-500"
          />
        </div>

        {/* Course Filter */}
        <div className="relative">
          <select
            value={filters.courseId || ''}
            onChange={(e) => onFiltersChange({
              ...filters,
              courseId: e.target.value ? parseInt(e.target.value) : null,
            })}
            className="w-full h-10 px-3 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
          >
            <option value="" className="bg-mtu-navy-800">Tüm Dersler</option>
            {courses.map(course => (
              <option key={course.id} value={course.id} className="bg-mtu-navy-800">
                {course.courseCode}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
        </div>

        {/* Date From */}
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
          <input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => onFiltersChange({
              ...filters,
              dateFrom: e.target.value || null,
            })}
            className="w-full h-10 px-3 pl-10 rounded-lg bg-white/5 border border-white/10 text-white text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
          />
        </div>

        {/* Date To */}
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
          <input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) => onFiltersChange({
              ...filters,
              dateTo: e.target.value || null,
            })}
            className="w-full h-10 px-3 pl-10 rounded-lg bg-white/5 border border-white/10 text-white text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
          />
        </div>
      </div>
    </div>
  );
}
