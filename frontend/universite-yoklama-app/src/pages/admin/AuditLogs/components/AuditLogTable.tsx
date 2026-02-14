'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  LogIn,
  LogOut,
  Smartphone,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  XCircle,
  Key,
  Ban,
  Clock,
  Trash2,
  ShieldAlert,
  Eye,
  User,
  Globe,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Select } from '@/components/atoms/Select';
import type { DeviceAuditLog } from '@/types/device.types';
import type { PaginationState } from '../types';
import { getActionConfig } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// PROPS INTERFACE
// ═══════════════════════════════════════════════════════════════════════════════

interface AuditLogTableProps {
  logs: DeviceAuditLog[];
  isLoading: boolean;
  onViewDetails: (log: DeviceAuditLog) => void;
  pagination: PaginationState;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ICON MAP - Backend action'ları ile uyumlu
// ═══════════════════════════════════════════════════════════════════════════════

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Smartphone,
  AlertTriangle,
  LogIn,
  LogOut,
  RefreshCw,
  CheckCircle,
  XCircle,
  Key,
  Ban,
  Clock,
  Trash2,
  ShieldAlert,
  Activity,
  SmartphoneOff: Smartphone, // Fallback
  QrCode: RefreshCw, // Fallback
};

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE SIZE OPTIONS
// ═══════════════════════════════════════════════════════════════════════════════

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '25', label: '25' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function AuditLogTable({
  logs,
  isLoading,
  onViewDetails,
  pagination,
  onPageChange,
  onPageSizeChange,
}: Readonly<AuditLogTableProps>) {
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      time: date.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  };

  const totalPages = Math.ceil(pagination.totalCount / pagination.pageSize) || 1;

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (logs.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Activity className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Kayıt Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Arama kriterlerinize uygun denetim kaydı bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <Activity className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Denetim Kayıtları</h3>
            <p className="text-sm text-mtu-gray-400">{pagination.totalCount} kayıt</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Zaman
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Kullanıcı
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                İşlem
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Durum
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                IP Adresi
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, index) => {
              const config = getActionConfig(log.action);
              const Icon = iconMap[config.icon] || Activity;
              const { date, time } = formatTimestamp(log.createdAt);

              return (
                <motion.tr
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                >
                  {/* Timestamp */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-mtu-gray-500" />
                      <div>
                        <p className="text-white text-sm">{date}</p>
                        <p className="text-xs text-mtu-gray-500">{time}</p>
                      </div>
                    </div>
                  </td>

                  {/* User */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-mtu-gray-500" />
                      <div>
                        <p className="text-white text-sm">
                          {log.userName || 'Bilinmiyor'}
                        </p>
                        {log.userEmail && (
                          <p className="text-xs text-mtu-gray-500">{log.userEmail}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Action */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div
                        className="p-1.5 rounded-lg"
                        style={{ backgroundColor: `${config.color}20` }}
                      >
                        <Icon
                          className="w-4 h-4"
                          style={{ color: config.color }}
                        />
                      </div>
                      <span className="text-white text-sm">{config.label}</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-4 px-4">
                    <Badge
                      variant={log.isSuccess ? 'success' : 'error'}
                      size="sm"
                    >
                      {log.isSuccess ? 'Başarılı' : 'Başarısız'}
                    </Badge>
                  </td>

                  {/* IP Address */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-mtu-gray-500" />
                      <span className="text-mtu-gray-300 text-sm font-mono">
                        {log.ipAddress || '-'}
                      </span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4 text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onViewDetails(log)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t border-white/10">
        <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
          <span>Sayfa başına:</span>
          <Select
            options={PAGE_SIZE_OPTIONS}
            value={String(pagination.pageSize)}
            onChange={(val) => onPageSizeChange(Number(val))}
            variant="glass"
            size="sm"
            maxHeight="160px"
            className="w-28"
          />
        </div>

        <div className="text-sm text-mtu-gray-400">
          {pagination.totalCount > 0
            ? `${(pagination.page - 1) * pagination.pageSize + 1}-${Math.min(
                pagination.page * pagination.pageSize,
                pagination.totalCount
              )} / ${pagination.totalCount}`
            : '0 kayıt'}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <span className="px-3 text-sm text-white">
            {pagination.page} / {totalPages}
          </span>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= totalPages}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}
