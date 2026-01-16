'use client';

import { Search, X, ChevronDown, ArrowUpDown } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { StudentFilters as StudentFiltersType, StudentAttendanceStatus } from '../types';
import { statusConfig } from '../types';

interface StudentFiltersProps {
  filters: StudentFiltersType;
  onSearchChange: (query: string) => void;
  onStatusChange: (status: 'all' | StudentAttendanceStatus) => void;
  onFiltersChange: (filters: StudentFiltersType) => void;
  onClearFilters: () => void;
  studentCounts: {
    all: number;
    Excellent: number;
    Good: number;
    Warning: number;
    Critical: number;
  };
}

export default function StudentFilters({
  filters,
  onSearchChange,
  onStatusChange,
  onFiltersChange,
  onClearFilters,
  studentCounts,
}: StudentFiltersProps) {
  const hasActiveFilters = filters.search || filters.status !== 'all';

  const statusOptions: { value: 'all' | StudentAttendanceStatus; label: string }[] = [
    { value: 'all', label: 'Tümü' },
    { value: 'Excellent', label: 'Mükemmel' },
    { value: 'Good', label: 'İyi' },
    { value: 'Warning', label: 'Uyarı' },
    { value: 'Critical', label: 'Kritik' },
  ];

  const sortOptions = [
    { value: 'name', label: 'İsim' },
    { value: 'studentNumber', label: 'Numara' },
    { value: 'attendanceRate', label: 'Katılım' },
    { value: 'absenceCount', label: 'Devamsızlık' },
  ];

  const toggleSortOrder = () => {
    onFiltersChange({
      ...filters,
      sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc',
    });
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400" />
        <Input
          type="text"
          placeholder="İsim veya numara ile ara..."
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

      {/* Status filters & Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        {/* Status filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {statusOptions.map(option => {
            const isActive = filters.status === option.value;
            const count = studentCounts[option.value];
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
                {option.label}
                <Badge
                  variant={isActive ? 'info' : 'soft'}
                  size="xs"
                  className={isActive ? '' : 'bg-white/10'}
                >
                  {count}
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

        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-mtu-gray-400">Sırala:</span>
          <div className="relative">
            <select
              value={filters.sortBy}
              onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value as any })}
              className="h-9 px-3 pr-8 rounded-lg bg-white/5 border border-white/10 text-white text-sm appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value} className="bg-mtu-navy-800">
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 pointer-events-none" />
          </div>
          <button
            onClick={toggleSortOrder}
            className={`
              p-2 rounded-lg border transition-all
              ${filters.sortOrder === 'desc'
                ? 'bg-mtu-turquoise-500/20 border-mtu-turquoise-500/30 text-mtu-turquoise-400'
                : 'bg-white/5 border-white/10 text-mtu-gray-400 hover:bg-white/10'
              }
            `}
            title={filters.sortOrder === 'asc' ? 'Artan sıra' : 'Azalan sıra'}
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
