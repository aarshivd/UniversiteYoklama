'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import type { StudentFilters as FilterType } from '../types';

interface StudentFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

export default function StudentFilters({
  filters,
  onChange,
}: StudentFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, search: e.target.value });
  };

  return (
    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
      {/* Search */}
      <div className="relative flex-1 w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
        <Input
          value={filters.search}
          onChange={handleSearchChange}
          placeholder="Ad, soyad, numara veya e-posta ile ara..."
          className="pl-10"
        />
      </div>
    </div>
  );
}
