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
import { cn } from '@/utils/cn';
import type { DeviceAuditLog } from '@/types/device.types';
import type { PaginationState } from '../types';
import { getActionConfig, getCategoryConfig, isDestructiveAction } from '../types';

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
// PAGE SIZE OPTIONS & HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

const getPlatformInfo = (userAgent?: string) => {
  if (!userAgent) return { label: 'Sistem', icon: Globe, colorClass: 'text-mtu-gray-400' };

  const ua = userAgent.toLowerCase();
  
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone') || ua.includes('okhttp') || ua.includes('dart') || ua.includes('cfnetwork')) {
    return { label: 'Mobil', icon: Smartphone, colorClass: 'text-mtu-orange-500 dark:text-mtu-orange-400' };
  }
  
  if (ua.includes('postman') || ua.includes('curl') || ua.includes('insomnia')) {
    return { label: 'Araç', icon: Activity, colorClass: 'text-mtu-gray-500' };
  }

  return { label: 'Web', icon: Globe, colorClass: 'text-mtu-turquoise-500 dark:text-mtu-turquoise-400' };
};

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
      <GlassCard variant="light" shadow="sm" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (logs.length === 0) {
    return (
      <GlassCard variant="light" shadow="sm" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 flex items-center justify-center mb-4">
            <Activity className="w-8 h-8 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Kayıt Bulunamadı</h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Arama kriterlerinize uygun denetim kaydı bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" shadow="sm" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-navy-600 to-mtu-turquoise-600 shadow-lg shadow-mtu-turquoise-500/20">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Denetim Kayıtları</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{pagination.totalCount.toLocaleString('tr-TR')} kayıt</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-mtu-gold-300/40 dark:border-mtu-gold-500/20 bg-mtu-navy-50/60 dark:bg-mtu-navy-800/30">
              <th className="text-center py-3 px-3 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300 w-12">
                #
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                Zaman
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                Kullanıcı
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                İşlem
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                Durum
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                IP & Cihaz
              </th>
              <th className="text-right py-3 px-4 text-xs font-semibold uppercase tracking-wider text-mtu-navy-600 dark:text-mtu-navy-300">
                Detay
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, index) => {
              const config = getActionConfig(log.action);
              const catConfig = getCategoryConfig(config.category);
              const destructive = isDestructiveAction(log.action);
              const Icon = iconMap[config.icon] || Activity;
              const { date, time } = formatTimestamp(log.createdAt);
              const rowNumber = (pagination.page - 1) * pagination.pageSize + index + 1;

              const iconBgClass = destructive
                ? 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/20 border-mtu-orange-200/50 dark:border-mtu-orange-500/30'
                : `${catConfig.bgClass} ${catConfig.borderClass}`;
              const iconTextClass = destructive
                ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                : catConfig.textClass;

              return (
                <motion.tr
                  key={log.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.015 }}
                  className={cn(
                    'border-b border-mtu-navy-100/50 dark:border-white/10 transition-all duration-300 border-l-2 align-middle',
                    log.isSuccess
                      ? 'border-l-transparent hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 hover:border-l-mtu-turquoise-400'
                      : 'bg-mtu-orange-50/30 dark:bg-mtu-orange-500/5 border-l-mtu-orange-400 hover:bg-mtu-orange-50/60 dark:hover:bg-mtu-orange-500/10'
                  )}
                >
                  {/* Row Number */}
                  <td className="py-4 px-3 text-center align-middle">
                    <span className="text-xs font-mono text-mtu-gray-400 dark:text-mtu-gray-500">{rowNumber}</span>
                  </td>

                  {/* Timestamp */}
                  <td className="py-4 px-4 align-middle">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500 shrink-0" />
                      <div>
                        <p className="text-mtu-navy-900 dark:text-white text-sm font-medium">{date}</p>
                        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-mono">{time}</p>
                      </div>
                    </div>
                  </td>

                  {/* User */}
                  <td className="py-4 px-4 align-middle">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                      <div>
                        <p className="text-mtu-navy-900 dark:text-white text-sm font-medium">
                          {log.userName || 'Bilinmiyor'}
                        </p>
                        {log.userEmail && (
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{log.userEmail}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Action */}
                  <td className="py-4 px-4 align-middle">
                    <div className="flex items-center gap-2">
                      <div className={cn('p-1.5 rounded-lg border shrink-0', iconBgClass)}>
                        <Icon className={cn('w-4 h-4', iconTextClass)} />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-mtu-navy-900 dark:text-white text-sm font-medium leading-tight">{config.label}</span>
                        <Badge variant={catConfig.badgeVariant as any} size="xs">{catConfig.label}</Badge>
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-4 px-4 align-middle">
                    <Badge
                      variant={log.isSuccess ? 'success' : 'error'}
                      size="sm"
                      dot={!log.isSuccess}
                      dotPulse={!log.isSuccess}
                    >
                      {log.isSuccess ? 'Başarılı' : 'Başarısız'}
                    </Badge>
                  </td>

                  {/* IP Address & Platform */}
                  <td className="py-4 px-4 align-middle">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm font-mono">
                          {log.ipAddress || '-'}
                        </span>
                      </div>
                      {(() => {
                        const platform = getPlatformInfo(log.userAgent);
                        const PlatformIcon = platform.icon;
                        return (
                          <div className="flex items-center gap-1.5 pl-0.5">
                            <PlatformIcon className={cn('w-3.5 h-3.5', platform.colorClass)} />
                            <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 font-medium">{platform.label}</span>
                          </div>
                        );
                      })()}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4 text-right align-middle">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onViewDetails(log)}
                    >
                      <Eye className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    </Button>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t border-mtu-navy-100/50 dark:border-white/10">
        <div className="flex items-center gap-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
          <span>Sayfa başına:</span>
          <Select
            options={PAGE_SIZE_OPTIONS}
            value={String(pagination.pageSize)}
            onChange={(val) => onPageSizeChange(Number(val))}
            variant="glass-light"
            size="sm"
            maxHeight="160px"
            className="w-28"
          />
        </div>

        <div className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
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

          <span className="px-3 text-sm">
            <span className="font-semibold text-mtu-navy-900 dark:text-white">{pagination.page}</span>
            <span className="text-mtu-gray-500 dark:text-mtu-gray-400"> / {totalPages}</span>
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
