'use client';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { StudentFilters as FilterType } from '../types';
import { STATUS_OPTIONS } from '../types';

interface StudentFiltersProps {
  filters: FilterType;
  faculties: { id: number; name: string }[];
  departments: { id: number; name: string }[];
  onChange: (filters: FilterType) => void;
}

export default function StudentFilters({
  filters,
  faculties,
  departments,
  onChange,
}: StudentFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  const handleFacultyChange = (value: string | number) => {
    const strValue = value.toString();
    onChange({
      ...filters,
      facultyId: strValue ? Number.parseInt(strValue, 10) : undefined,
      departmentId: undefined, // Reset department when faculty changes
    });
  };

  const handleDepartmentChange = (value: string | number) => {
    const strValue = value.toString();
    onChange({
      ...filters,
      departmentId: strValue ? Number.parseInt(strValue, 10) : undefined,
    });
  };

  const handleStatusChange = (value: string | number) => {
    const strValue = value.toString();
    let isActive: boolean | undefined;
    if (strValue === 'active') isActive = true;
    else if (strValue === 'inactive') isActive = false;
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
            placeholder="Ad, soyad, numara veya e-posta ile ara..."
            className="pl-10"
          />
        </div>

        {/* Filter indicator */}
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
          <label className="text-xs text-mtu-gray-400 mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3" />
            Fakülte
          </label>
          <Select
            value={filters.facultyId?.toString() || ''}
            onChange={handleFacultyChange}
            options={facultyOptions}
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
          />
        </div>

        {/* Status Filter */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={statusValue}
            onChange={handleStatusChange}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>
    </div>
  );
}
