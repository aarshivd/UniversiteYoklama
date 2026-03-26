'use client';

import { useTranslation } from '@/hooks/useTranslation';

import {
  Activity,
  Clock,
  User,
  Smartphone,
  Globe,
  LogIn,
  LogOut,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  XCircle,
  Key,
  Ban,
  Trash2,
  ShieldAlert,
  Link,
  FileText,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { DeviceAuditLog } from '@/types/device.types';
import { getActionConfig, getCategoryConfig, isDestructiveAction } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// PROPS INTERFACE
// ═══════════════════════════════════════════════════════════════════════════════

interface LogDetailModalProps {
  log: DeviceAuditLog | null;
  isOpen: boolean;
  onClose: () => void;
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
  SmartphoneOff: Smartphone,
  QrCode: RefreshCw,
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function LogDetailModal({ log, isOpen, onClose }: Readonly<LogDetailModalProps>) {
  const { t } = useTranslation();
  if (!log) return null;

  const config = getActionConfig(log.action);
  const catConfig = getCategoryConfig(config.category);
  const destructive = isDestructiveAction(log.action);
  const Icon = iconMap[config.icon] || Activity;

  const actionBgClass = destructive
    ? 'bg-mtu-orange-100/80 dark:bg-mtu-orange-500/20 border-mtu-orange-200/50 dark:border-mtu-orange-500/30'
    : `${catConfig.bgClass} ${catConfig.borderClass}`;
  const actionTextClass = destructive
    ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
    : catConfig.textClass;

  const formatTimestamp = (timestamp: string) => {
  
    const date = new Date(timestamp);
    return date.toLocaleString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Kayıt Detayları" size="lg">
      <div className="space-y-4">

        {/* Action Type & Status */}
        <div className="flex items-center justify-between p-4 rounded-xl glass-inner">
          <div className="flex items-center gap-3">
            <div className={cn('p-3 rounded-xl border', actionBgClass)}>
              <Icon className={cn('w-6 h-6', actionTextClass)} />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-semibold">{config.label}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={catConfig.badgeVariant as any} size="xs">{catConfig.label}</Badge>
                <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Kayıt #{log.id}</span>
              </div>
            </div>
          </div>
          <Badge
            variant={log.isSuccess ? 'success' : 'error'}
            size="lg"
            dot={!log.isSuccess}
            dotPulse={!log.isSuccess}
          >
            {log.isSuccess ? 'Başarılı' : 'Başarısız'}
          </Badge>
        </div>

        {/* Timestamp */}
        <div className="p-4 rounded-xl glass-inner">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-lg bg-mtu-gold-100/80 dark:bg-mtu-gold-500/20 border border-mtu-gold-200/50 dark:border-mtu-gold-500/30">
              <Clock className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">Zaman Damgası</h4>
          </div>
          <p className="text-mtu-navy-900 dark:text-white font-medium pl-1">
            {formatTimestamp(log.createdAt)}
          </p>
        </div>

        {/* User Info */}
        {(log.userName || log.userEmail || log.userId) && (
          <div className="p-4 rounded-xl glass-inner">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-mtu-navy-100/80 dark:bg-mtu-navy-500/20 border border-mtu-navy-200/50 dark:border-mtu-navy-500/30">
                <User className="w-4 h-4 text-mtu-navy-700 dark:text-mtu-navy-400" />
              </div>
              <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">Kullanıcı Bilgileri</h4>
            </div>
            <div className="space-y-1">
              {log.userName && (
                <div className="flex items-center justify-between py-1.5 border-b border-mtu-navy-100/30 dark:border-white/5">
                  <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Ad Soyad</span>
                  <span className="text-sm text-mtu-navy-900 dark:text-white font-medium">{log.userName}</span>
                </div>
              )}
              {log.userEmail && (
                <div className="flex items-center justify-between py-1.5 border-b border-mtu-navy-100/30 dark:border-white/5">
                  <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">E-posta</span>
                  <span className="text-sm text-mtu-navy-900 dark:text-white">{log.userEmail}</span>
                </div>
              )}
              {log.userId && (
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Kullanıcı ID</span>
                  <span className="text-sm text-mtu-navy-900 dark:text-white font-mono">#{log.userId}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Device & Network Info */}
        {(log.ipAddress || log.deviceHashSuffix || log.endpoint) && (
          <div className="p-4 rounded-xl glass-inner">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/20 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30">
                <Smartphone className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">Cihaz & Ağ Bilgileri</h4>
            </div>
            <div className="space-y-1">
              {log.ipAddress && (
                <div className="flex items-center justify-between py-1.5 border-b border-mtu-navy-100/30 dark:border-white/5">
                  <div className="flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">IP Adresi</span>
                  </div>
                  <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 font-mono">{log.ipAddress}</span>
                </div>
              )}
              {log.deviceHashSuffix && (
                <div className="flex items-center justify-between py-1.5 border-b border-mtu-navy-100/30 dark:border-white/5">
                  <div className="flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Cihaz Hash</span>
                  </div>
                  <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 font-mono">...{log.deviceHashSuffix}</span>
                </div>
              )}
              {log.endpoint && (
                <div className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-1.5">
                    <Link className="w-3.5 h-3.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Endpoint</span>
                  </div>
                  <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 font-mono text-right max-w-[60%] truncate">{log.endpoint}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Details */}
        {log.details && (
          <div className="p-4 rounded-xl glass-inner">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-mtu-navy-100/80 dark:bg-mtu-navy-500/20 border border-mtu-navy-200/50 dark:border-mtu-navy-500/30">
                <FileText className="w-4 h-4 text-mtu-navy-700 dark:text-mtu-navy-400" />
              </div>
              <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">{t('common.details')}</h4>
            </div>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 pl-1">{log.details}</p>
          </div>
        )}

        {/* Error Message (if failed) */}
        {!log.isSuccess && log.errorMessage && (
          <div className="p-4 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/30">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-mtu-orange-100 dark:bg-mtu-orange-500/20 border border-mtu-orange-200/50 dark:border-mtu-orange-500/30">
                <AlertTriangle className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400" />
              </div>
              <h4 className="text-sm font-semibold text-mtu-orange-700 dark:text-mtu-orange-400">Hata Mesajı</h4>
            </div>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 font-mono pl-1">{log.errorMessage}</p>
          </div>
        )}

      </div>
    </Modal>
  );
}
