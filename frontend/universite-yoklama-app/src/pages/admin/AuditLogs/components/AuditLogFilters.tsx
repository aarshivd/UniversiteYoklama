'use client';

import { Search, Filter, X, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import type { AuditLogFilters as FilterType, DeviceAuditAction } from '../types';
import { AUDIT_ACTION_OPTIONS, SUCCESS_STATUS_OPTIONS } from '../types';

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
    filters.action ||
    filters.startDate ||
    filters.endDate ||
    filters.isSuccess !== undefined;

  const clearFilters = () => {
    onChange({
      searchTerm: filters.searchTerm,
      action: undefined,
      startDate: undefined,
      endDate: undefined,
      userId: undefined,
      departmentId: undefined,
      facultyId: undefined,
      isSuccess: undefined,
    });
  };

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-mtu-turquoise-400" />
        <span className="text-sm font-medium text-white">Filtreler</span>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="ml-auto text-mtu-gray-400 hover:text-white"
          >
            <X className="w-4 h-4 mr-1" />
            Temizle
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="text-xs text-mtu-gray-400 mb-1 block">Ara</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
            <Input
              value={filters.searchTerm}
              onChange={(e) => onChange({ ...filters, searchTerm: e.target.value })}
              placeholder="Kullanıcı, IP adresi veya detay ara..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Action Type */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">İşlem Tipi</label>
          <Select
            value={filters.action || ''}
            onChange={(val) =>
              onChange({ ...filters, action: (val as DeviceAuditAction) || undefined })
            }
            options={AUDIT_ACTION_OPTIONS}
          />
        </div>

        {/* Success Status */}
        <div>
          <label className="text-xs text-mtu-gray-400 mb-1 block">Durum</label>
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
            <label className="flex items-center gap-1 text-xs text-mtu-gray-400 mb-1">
              <Calendar className="w-3 h-3" />
              Başlangıç
            </label>
            <Input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value || undefined })
              }
            />
          </div>
          <div>
            <label className="text-xs text-mtu-gray-400 mb-1 block">Bitiş</label>
            <Input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value || undefined })
              }
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
