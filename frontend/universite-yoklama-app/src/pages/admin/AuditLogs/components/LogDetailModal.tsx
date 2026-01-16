'use client';

import {
  Activity,
  Clock,
  User,
  FileText,
  Hash,
  Globe,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  UserCheck,
  Smartphone,
  Shield,
  Settings,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { AuditLog, ActivityType } from '../types';
import { getActivityTypeConfig } from '../types';

interface LogDetailModalProps {
  log: AuditLog | null;
  onClose: () => void;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  UserCheck,
  FileText,
  Smartphone,
  Shield,
  Settings,
};

export default function LogDetailModal({ log, onClose }: LogDetailModalProps) {
  if (!log) return null;

  const config = getActivityTypeConfig(log.activityType);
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

  const getActivityBadgeVariant = (type: ActivityType) => {
    switch (type) {
      case 'Create':
        return 'success';
      case 'Update':
        return 'info';
      case 'Delete':
        return 'error';
      case 'Login':
      case 'Logout':
        return 'default';
      case 'Attendance':
        return 'info';
      case 'Excuse':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Kayıt Detayları" size="md">
      <div className="space-y-6">
        {/* Activity Type & Time */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="p-3 rounded-xl"
              style={{ backgroundColor: `${config.color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color: config.color }} />
            </div>
            <div>
              <Badge
                variant={getActivityBadgeVariant(log.activityType)}
                size="lg"
              >
                {config.label}
              </Badge>
              <p className="text-sm text-mtu-gray-400 mt-1">
                Kayıt #{log.id}
              </p>
            </div>
          </div>
        </div>

        {/* Timestamp */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-mtu-gray-500" />
            <div>
              <p className="text-sm text-mtu-gray-400">Zaman Damgası</p>
              <p className="text-white font-medium">
                {formatTimestamp(log.timestamp)}
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Entity Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Varlık Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Varlık Adı</p>
                <p className="text-white">{log.entityName}</p>
              </div>
            </div>
            {log.entityId && (
              <div className="flex items-center gap-3">
                <Hash className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Varlık ID</p>
                  <p className="text-white">{log.entityId}</p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Activity Details */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-mtu-turquoise-400" />
            <h4 className="text-white font-medium">İşlem Açıklaması</h4>
          </div>
          <p className="text-mtu-gray-300">{log.activity}</p>
        </GlassCard>

        {/* User Info (if available) */}
        {(log.userName || log.userRole) && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-4">Kullanıcı Bilgileri</h4>
            <div className="space-y-3">
              {log.userName && (
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Kullanıcı</p>
                    <p className="text-white">{log.userName}</p>
                  </div>
                </div>
              )}
              {log.userRole && (
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Rol</p>
                    <p className="text-white">{log.userRole}</p>
                  </div>
                </div>
              )}
              {log.ipAddress && (
                <div className="flex items-center gap-3">
                  <Globe className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">IP Adresi</p>
                    <p className="text-white font-mono text-sm">{log.ipAddress}</p>
                  </div>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Additional Details (if available) */}
        {log.details && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-3">Ek Detaylar</h4>
            <div className="p-3 rounded-lg bg-white/5 font-mono text-sm text-mtu-gray-300 whitespace-pre-wrap">
              {log.details}
            </div>
          </GlassCard>
        )}
      </div>
    </Modal>
  );
}
