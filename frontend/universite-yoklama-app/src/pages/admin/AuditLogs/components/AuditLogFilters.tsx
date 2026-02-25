'use client';

import { Search, Filter, X } from 'lucide-react';
import { format, parse } from 'date-fns';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { DatePicker } from '@/components/atoms/DatePicker';
import type { AuditLogFilters as FilterType } from '../types';
import { CATEGORY_OPTIONS, SUCCESS_STATUS_OPTIONS, getActionsByCategory } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// PROPS INTERFACE
// ═══════════════════════════════════════════════════════════════════════════════

interface AuditLogFiltersProps {
  filters: FilterType;
  onChange: (filters: FilterType) => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function AuditLogFilters({
  filters,
  onChange,
}: Readonly<AuditLogFiltersProps>) {
  const hasFilters =
    filters.category ||
    filters.action ||
    filters.startDate ||
    filters.endDate ||
    filters.isSuccess !== undefined;

  const clearFilters = () => {
    onChange({
      searchTerm: filters.searchTerm,
      category: undefined,
      action: undefined,
      startDate: undefined,
      endDate: undefined,
      userId: undefined,
      departmentId: undefined,
      facultyId: undefined,
      isSuccess: undefined,
    });
  };

  // Get action options based on selected category
  const actionOptions = [
    { value: '', label: 'Tüm İşlemler' },
    ...getActionsByCategory(filters.category || '').map((a) => ({
      value: a.value,
      label: a.label,
    })),
  ];

  return (
    <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white">Filtreler</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
            <Input
              value={filters.searchTerm}
              onChange={(e) => onChange({ ...filters, searchTerm: e.target.value })}
              placeholder="Kullanıcı, IP adresi veya detay ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Kategori</label>
          <Select
            value={filters.category || ''}
            onChange={(val) =>
              onChange({ ...filters, category: val || undefined, action: undefined })
            }
            options={CATEGORY_OPTIONS}
          />
        </div>

        {/* Action Type */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">İşlem Tipi</label>
          <Select
            value={filters.action || ''}
            onChange={(val) =>
              onChange({ ...filters, action: val || undefined })
            }
            options={actionOptions}
          />
        </div>

        {/* Success Status */}
        <div>
          <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Durum</label>
          <Select
            value={filters.isSuccess === undefined ? '' : String(filters.isSuccess)}
            onChange={(val) =>
              onChange({
                ...filters,
                isSuccess: val === '' ? undefined : val === 'true',
              })
            }
            options={SUCCESS_STATUS_OPTIONS}
          />
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Başlangıç</label>
            <DatePicker
              value={filters.startDate ? parse(filters.startDate, 'yyyy-MM-dd', new Date()) : undefined}
              onChange={(date) => onChange({ ...filters, startDate: date ? format(date, 'yyyy-MM-dd') : undefined })}
              placeholder="gg.aa.yyyy"
              variant="glass"
              size="md"
              clearable
              floatingLabel={false}
            />
          </div>
          <div>
            <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Bitiş</label>
            <DatePicker
              value={filters.endDate ? parse(filters.endDate, 'yyyy-MM-dd', new Date()) : undefined}
              onChange={(date) => onChange({ ...filters, endDate: date ? format(date, 'yyyy-MM-dd') : undefined })}
              placeholder="gg.aa.yyyy"
              variant="glass"
              size="md"
              clearable
              floatingLabel={false}
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
