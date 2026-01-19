'use client';

import {
  Activity,
  Clock,
  User,
  Hash,
  Globe,
  LogIn,
  LogOut,
  Smartphone,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  XCircle,
  Key,
  Ban,
  Clock as ClockIcon,
  Trash2,
  ShieldAlert,
  Link,
  FileText,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { DeviceAuditLog } from '@/types/device.types';
import { getActionConfig } from '../types';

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
  Clock: ClockIcon,
  Trash2,
  ShieldAlert,
  Activity,
  SmartphoneOff: Smartphone, // Fallback
  QrCode: RefreshCw, // Fallback
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function LogDetailModal({ log, isOpen, onClose }: Readonly<LogDetailModalProps>) {
  if (!log) return null;

  const config = getActionConfig(log.action);
  const Icon = iconMap[config.icon] || Activity;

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
    <Modal isOpen={isOpen} onClose={onClose} title="Kayıt Detayları" size="md">
      <div className="space-y-6">
        {/* Action Type & Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="p-3 rounded-xl"
              style={{ backgroundColor: `${config.color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color: config.color }} />
            </div>
            <div>
              <p className="text-white font-medium">{config.label}</p>
              <p className="text-sm text-mtu-gray-400">
                Kayıt #{log.id}
              </p>
            </div>
          </div>
          <Badge
            variant={log.isSuccess ? 'success' : 'error'}
            size="lg"
          >
            {log.isSuccess ? 'Başarılı' : 'Başarısız'}
          </Badge>
        </div>

        {/* Timestamp */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-mtu-gray-500" />
            <div>
              <p className="text-sm text-mtu-gray-400">Zaman Damgası</p>
              <p className="text-white font-medium">
                {formatTimestamp(log.createdAt)}
              </p>
            </div>
          </div>
        </GlassCard>

        {/* User Info */}
        {(log.userName || log.userEmail || log.userId) && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-4">Kullanıcı Bilgileri</h4>
            <div className="space-y-3">
              {log.userName && (
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Kullanıcı Adı</p>
                    <p className="text-white">{log.userName}</p>
                  </div>
                </div>
              )}
              {log.userEmail && (
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">E-posta</p>
                    <p className="text-white">{log.userEmail}</p>
                  </div>
                </div>
              )}
              {log.userId && (
                <div className="flex items-center gap-3">
                  <Hash className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Kullanıcı ID</p>
                    <p className="text-white">{log.userId}</p>
                  </div>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Device & Network Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Cihaz & Ağ Bilgileri</h4>
          <div className="space-y-3">
            {log.ipAddress && (
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">IP Adresi</p>
                  <p className="text-white font-mono text-sm">{log.ipAddress}</p>
                </div>
              </div>
            )}
            {log.deviceHashSuffix && (
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Cihaz Hash</p>
                  <p className="text-white font-mono text-sm">...{log.deviceHashSuffix}</p>
                </div>
              </div>
            )}
            {log.endpoint && (
              <div className="flex items-center gap-3">
                <Link className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Endpoint</p>
                  <p className="text-white font-mono text-sm">{log.endpoint}</p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Details */}
        {log.details && (
          <GlassCard variant="light" padding="md">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-mtu-turquoise-400" />
              <h4 className="text-white font-medium">Detaylar</h4>
            </div>
            <p className="text-mtu-gray-300">{log.details}</p>
          </GlassCard>
        )}

        {/* Error Message (if failed) */}
        {!log.isSuccess && log.errorMessage && (
          <GlassCard variant="light" padding="md" className="border border-red-500/20">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <h4 className="text-red-400 font-medium">Hata Mesajı</h4>
            </div>
            <p className="text-red-300 font-mono text-sm">{log.errorMessage}</p>
          </GlassCard>
        )}
      </div>
    </Modal>
  );
}
