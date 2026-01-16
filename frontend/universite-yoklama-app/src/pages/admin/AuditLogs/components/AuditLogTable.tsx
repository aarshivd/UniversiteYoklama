'use client';

import { motion } from 'framer-motion';
import {
  Activity,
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
  Eye,
  Clock,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { AuditLog, ActivityType } from '../types';
import { getActivityTypeConfig } from '../types';

interface AuditLogTableProps {
  logs: AuditLog[];
  isLoading: boolean;
  onViewDetails: (log: AuditLog) => void;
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

export default function AuditLogTable({
  logs,
  isLoading,
  onViewDetails,
}: AuditLogTableProps) {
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

  if (isLoading) {
    return (
      <GlassCard variant="solid" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (logs.length === 0) {
    return (
      <GlassCard variant="solid" padding="lg">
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
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <Activity className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Denetim Kayıtları</h3>
            <p className="text-sm text-mtu-gray-400">{logs.length} kayıt</p>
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
                İşlem
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Varlık
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Detay
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log, index) => {
              const config = getActivityTypeConfig(log.activityType);
              const Icon = iconMap[config.icon] || Settings;
              const { date, time } = formatTimestamp(log.timestamp);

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

                  {/* Activity Type */}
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
                      <Badge
                        variant={getActivityBadgeVariant(log.activityType)}
                        size="sm"
                      >
                        {config.label}
                      </Badge>
                    </div>
                  </td>

                  {/* Entity */}
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-white font-medium">{log.entityName}</p>
                      {log.entityId && (
                        <p className="text-xs text-mtu-gray-500">ID: {log.entityId}</p>
                      )}
                    </div>
                  </td>

                  {/* Activity */}
                  <td className="py-4 px-4">
                    <p className="text-mtu-gray-300 text-sm max-w-xs truncate">
                      {log.activity}
                    </p>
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
    </GlassCard>
  );
}
