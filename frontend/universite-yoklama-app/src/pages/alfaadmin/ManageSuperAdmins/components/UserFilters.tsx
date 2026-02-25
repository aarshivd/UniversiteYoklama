'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// USER FILTERS — Dual-theme glassmorphism with MTU colors
// ═══════════════════════════════════════════════════════════════════════════════

import { Filter, Search, X } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { FacultyDetail } from '@/types/faculty.types';
import { defaultFilters, type AlfaUserFilters } from '../types';

interface UserFiltersProps {
  filters: AlfaUserFilters;
  onChange: (filters: AlfaUserFilters) => void;
  faculties: FacultyDetail[];
}

const ROLE_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'SuperAdmin', label: 'Dekan' },
  { value: 'Admin', label: 'Danışman' },
  { value: 'Teacher', label: 'Öğretmen' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Tümü' },
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Pasif' },
];

export default function UserFilters({ filters, onChange, faculties }: Readonly<UserFiltersProps>) {
  const hasFilters = filters.role !== undefined || filters.facultyId !== undefined || filters.isActive !== undefined;

  const clearFilters = () => onChange({ ...defaultFilters, search: filters.search });

  const facultyOptions = [
    { value: '', label: 'Tüm Fakülteler' },
    ...faculties.map((f) => ({
      value: f.id.toString(),
      label: f.name,
    })),
  ];

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">Filtreler</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="İsim veya e-posta ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Role Filter */}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">Rol</label>
          <Select
            value={filters.role || ''}
            onChange={(val) => onChange({ ...filters, role: val === '' ? undefined : val as AlfaUserFilters['role'] })}
            options={ROLE_OPTIONS}
          />
        </div>

        {/* Faculty Filter */}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">Fakülte</label>
          <Select
            value={filters.facultyId?.toString() || ''}
            onChange={(val) => onChange({ ...filters, facultyId: val === '' ? undefined : Number(val) })}
            options={facultyOptions}
          />
        </div>

        {/* Status Filter */}
        <div>
          <label className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={filters.isActive === undefined ? '' : filters.isActive.toString()}
            onChange={(val) => onChange({ ...filters, isActive: val === '' ? undefined : val === 'true' })}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>
    </GlassCard>
  );
}
