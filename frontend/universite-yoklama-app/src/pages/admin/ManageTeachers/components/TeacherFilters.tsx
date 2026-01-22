'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { TeacherFilters as FilterType } from '../types';
import { STATUS_OPTIONS } from '../types';

interface TeacherFiltersProps {
  filters: FilterType;
  faculties: { id: number; name: string }[];
  departments: { id: number; name: string }[];
  onChange: (filters: FilterType) => void;
}

export default function TeacherFilters({
  filters,
  faculties,
  departments,
  onChange,
}: TeacherFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  const handleFacultyChange = (value: string | number) => {
    const numVal = typeof value === 'number' ? value : (value ? parseInt(value, 10) : undefined);
    onChange({
      ...filters,
      facultyId: numVal,
      departmentId: undefined,
    });
  };

  const handleDepartmentChange = (value: string | number) => {
    const numVal = typeof value === 'number' ? value : (value ? parseInt(value, 10) : undefined);
    onChange({
      ...filters,
      departmentId: numVal,
    });
  };

  const handleStatusChange = (value: string | number) => {
    const strVal = typeof value === 'string' ? value : value.toString();
    let isActive: boolean | undefined;
    if (strVal === 'active') isActive = true;
    else if (strVal === 'inactive') isActive = false;
    else isActive = undefined;

    onChange({ ...filters, isActive });
  };

  const hasFilters =
    filters.facultyId || filters.departmentId || filters.isActive !== undefined;

  const clearFilters = () => {
    onChange({
      search: filters.search,
      facultyId: undefined,
      departmentId: undefined,
      isActive: undefined,
    });
  };

  const facultyOptions = [
    { value: '', label: 'Tüm Fakülteler' },
    ...faculties.map((f) => ({ value: f.id.toString(), label: f.name })),
  ];

  const departmentOptions = [
    { value: '', label: 'Tüm Bölümler' },
    ...departments.map((d) => ({ value: d.id.toString(), label: d.name })),
  ];

  const statusValue = filters.isActive === true
    ? 'active'
    : filters.isActive === false
    ? 'inactive'
    : 'all';

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            value={filters.search}
            onChange={handleSearchChange}
            placeholder="Ad, soyad veya e-posta ile ara..."
            className="pl-10"
          />
        </div>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-mtu-gray-400 hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Filtreleri Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Faculty Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Fakülte</label>
          <Select
            value={filters.facultyId?.toString() || ''}
            onChange={handleFacultyChange}
            options={facultyOptions}
            aria-label="Fakülte filtresi"
          />
        </div>

        {/* Department Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Bölüm</label>
          <Select
            value={filters.departmentId?.toString() || ''}
            onChange={handleDepartmentChange}
            options={departmentOptions}
            disabled={!filters.facultyId}
            aria-label="Bölüm filtresi"
          />
        </div>

        {/* Status Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={statusValue}
            onChange={handleStatusChange}
            options={STATUS_OPTIONS}
            aria-label="Durum filtresi"
          />
        </div>
      </div>
    </div>
  );
}
