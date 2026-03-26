'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// REPORT FILTERS COMPONENT
// Glassmorphism filter controls with gradient icon, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useCallback, useMemo, useRef, useEffect } from 'react';
import { Filter, X, ArrowUpDown } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { ReportFilters as FilterType } from '../types';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface ReportFiltersProps {
  readonly filters: FilterType;
  readonly onChange: (filters: FilterType) => void;
  readonly departments: DepartmentAttendanceSummary[];
}

const SORT_OPTIONS = [
  { value: 'attendance-desc', label: 'Katılım (Yüksek → Düşük)' },
  { value: 'attendance-asc', label: 'Katılım (Düşük → Yüksek)' },
  { value: 'students-desc', label: 'Öğrenci Sayısı (Yüksek → Düşük)' },
  { value: 'students-asc', label: 'Öğrenci Sayısı (Düşük → Yüksek)' },
  { value: 'risk-desc', label: 'Riskli Öğrenci (Yüksek → Düşük)' },
  { value: 'risk-asc', label: 'Riskli Öğrenci (Düşük → Yüksek)' },
];

// Type guards for safe parsing
const VALID_SORT_BY = ['attendance', 'students', 'courses', 'risk'] as const;
const VALID_SORT_ORDER = ['asc', 'desc'] as const;

type SortBy = typeof VALID_SORT_BY[number];
type SortOrder = typeof VALID_SORT_ORDER[number];

const isSortBy = (value: string): value is SortBy => {
  
  return VALID_SORT_BY.includes(value as SortBy);
};

const isSortOrder = (value: string): value is SortOrder => {
  
  return VALID_SORT_ORDER.includes(value as SortOrder);
};

export default function ReportFilters({
  filters,
  onChange,
  departments,
}: ReportFiltersProps) {
  const hasFilters = filters.departmentId !== undefined;

  // Use ref to maintain stable callbacks while accessing current filter values
  const filtersRef = useRef(filters);
  useEffect(() => {
  
    filtersRef.current = filters;
  }, [filters]);

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'Tüm Bölümler' },
      ...departments.map((d) => ({
        value: d.departmentId.toString(),
        label: d.departmentName,
      })),
    ],
    [departments]
  );

  const currentSortValue = `${filters.sortBy || 'attendance'}-${filters.sortOrder || 'desc'}`;

  const handleDepartmentChange = useCallback(
    (val: string | number) => {
  
      const stringValue = String(val);
      const departmentId = stringValue ? Number(stringValue) : undefined;
      onChange({
        ...filtersRef.current,
        departmentId: departmentId && !Number.isNaN(departmentId) ? departmentId : undefined,
      });
    },
    [onChange]
  );

  const handleSortChange = useCallback(
    (value: string | number) => {
  
      const stringValue = String(value);
      const parts = stringValue.split('-');
      if (parts.length !== 2) return;

      const [sortByCandidate, sortOrderCandidate] = parts;

      // Guard against empty strings and validate types
      if (
        sortByCandidate &&
        sortOrderCandidate &&
        isSortBy(sortByCandidate) &&
        isSortOrder(sortOrderCandidate)
      ) {
        onChange({ ...filtersRef.current, sortBy: sortByCandidate, sortOrder: sortOrderCandidate });
      }
    },
    [onChange]
  );

  const clearFilters = useCallback(() => {
  
    onChange({
      departmentId: undefined,
      dateRange: 'all',
      sortBy: 'attendance',
      sortOrder: 'desc',
    });
  }, [onChange]);

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Filter className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">Filtreler</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-400 hover:text-red-500 dark:hover:text-red-400"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Department */}
        <div>
          <label htmlFor="department-filter" className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">
            Bölüm
          </label>
          <Select
            id="department-filter"
            variant="default"
            value={filters.departmentId?.toString() || ''}
            onChange={handleDepartmentChange}
            options={departmentOptions}
            aria-label="Bölüm seçeneği"
          />
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="sort-filter" className="flex items-center gap-1 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">
            <ArrowUpDown className="w-3 h-3" />
            Sıralama
          </label>
          <Select
            id="sort-filter"
            variant="default"
            value={currentSortValue}
            onChange={handleSortChange}
            options={SORT_OPTIONS}
            aria-label="Sıralama seçeneği"
          />
        </div>
      </div>
    </GlassCard>
  );
}
