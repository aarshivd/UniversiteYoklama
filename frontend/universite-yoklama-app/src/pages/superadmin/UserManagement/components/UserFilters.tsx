'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// USER FILTERS COMPONENT
// Glassmorphism unified filters for user management
// ═══════════════════════════════════════════════════════════════════════════════

import { Search, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { UserManagementFilters } from '../types';
import type { DepartmentDetail } from '@/types/faculty.types';

interface UserFiltersProps {
  filters: UserManagementFilters;
  onChange: (filters: UserManagementFilters) => void;
  departments: DepartmentDetail[];
}

const ROLE_OPTIONS = [
  { value: '', label: 'Tüm Roller' },
  { value: 'Admin', label: 'Danışman' },
  { value: 'Teacher', label: 'Öğretmen' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Pasif' },
];

export default function UserFilters({
  filters,
  onChange,
  departments,
}: UserFiltersProps) {
  const hasFilters =
    filters.departmentId !== undefined ||
    filters.role !== undefined ||
    filters.isActive !== undefined;

  const departmentOptions = [
    { value: '', label: 'Tüm Bölümler' },
    ...departments.map((d) => ({
      value: d.id.toString(),
      label: d.name,
    })),
  ];

  const clearFilters = () => {
    onChange({
      search: filters.search,
      departmentId: undefined,
      role: undefined,
      isActive: undefined,
    });
  };

  return (
    <GlassCard variant="light" padding="md" shadow="sm">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500 z-10" />
          <Input
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="İsim, e-posta veya bölüm ara..."
            className="pl-10"
          />
        </div>

        {/* Department */}
        <div className="w-full sm:w-44">
          <Select
            value={filters.departmentId?.toString() || ''}
            onChange={(val) => {
              const stringValue = String(val);
              const departmentId = stringValue ? Number(stringValue) : undefined;
              onChange({
                ...filters,
                departmentId: departmentId && !Number.isNaN(departmentId) ? departmentId : undefined,
              });
            }}
            options={departmentOptions}
          />
        </div>

        {/* Role */}
        <div className="w-full sm:w-36">
          <Select
            value={filters.role || ''}
            onChange={(val) => {
              const stringValue = String(val);
              onChange({
                ...filters,
                role: stringValue === '' ? undefined : (stringValue as 'Admin' | 'Teacher'),
              });
            }}
            options={ROLE_OPTIONS}
          />
        </div>

        {/* Status */}
        <div className="w-full sm:w-36">
          <Select
            value={filters.isActive === undefined ? '' : filters.isActive.toString()}
            onChange={(val) => {
              const stringValue = String(val);
              onChange({
                ...filters,
                isActive: stringValue === '' ? undefined : stringValue === 'true',
              });
            }}
            options={STATUS_OPTIONS}
          />
        </div>

        {/* Clear */}
        {hasFilters && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={clearFilters}
            className="text-mtu-gray-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10 flex-shrink-0"
            title="Filtreleri Temizle"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </GlassCard>
  );
}
