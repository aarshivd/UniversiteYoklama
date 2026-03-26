import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { DEVICE_STATUS_OPTIONS } from '../types';
import type { DeviceManagementFilters } from '../types';

interface Props {
  filters: DeviceManagementFilters;
  onChange: (filters: DeviceManagementFilters) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function DeviceFilters({ filters, onChange, onRefresh, isRefreshing }: Props) {
  const [searchValue, setSearchValue] = useState(filters.search);

  // Always hold the latest filters in a ref to avoid stale closures in debounce
  const filtersRef = useRef(filters);
  useEffect(() => {
  
    filtersRef.current = filters;
  }, [filters]);

  // Debounce search input (300ms) — reads from ref, never stale
  useEffect(() => {
  
    const timer = setTimeout(() => {
  
      if (searchValue !== filtersRef.current.search) {
        onChange({ ...filtersRef.current, search: searchValue, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  // Sync if parent resets search externally
  useEffect(() => {
  
    setSearchValue(filters.search);
  }, [filters.search]);

  const handleRefresh = useCallback(() => {
  
    onRefresh?.();
  }, [onRefresh]);

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
      <div className="flex-1 w-full">
        <Input
          placeholder="Ad, öğrenci no veya e-posta ara..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </div>
      <div className="w-full sm:w-48">
        <Select
          value={filters.hasDevice === undefined ? '' : String(filters.hasDevice)}
          onChange={(val) => {
  
            const strVal = String(val);
            onChange({
              ...filtersRef.current,
              hasDevice: strVal === '' ? undefined : strVal === 'true',
              page: 1,
            });
          }}
          options={DEVICE_STATUS_OPTIONS}
        />
      </div>
      {onRefresh && (
        <Button
          variant="ghost"
          size="md"
          onClick={handleRefresh}
          disabled={isRefreshing}
          title="Verileri yenile"
          className="shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </Button>
      )}
    </div>
  );
}
