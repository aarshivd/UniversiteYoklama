'use client';

import {
  Smartphone,
  User,
  Mail,
  Hash,
  Building2,
  Clock,
  FileText,
  CheckCircle,
  XCircle,
  Globe,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { DeviceChangeRequest } from '../types';
import { STATUS_LABELS, STATUS_COLORS } from '../types';

interface RequestDetailModalProps {
  request: DeviceChangeRequest;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}

export default function RequestDetailModal({
  request,
  onClose,
  onApprove,
  onReject,
}: RequestDetailModalProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isPending = request.status === 'Pending';

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Talep Detayları"
      size="lg"
    >
      <div className="space-y-6">
        {/* Status */}
        <div className="flex items-center justify-between">
          <Badge
            variant={
              request.status === 'Approved'
                ? 'success'
                : request.status === 'Rejected'
                ? 'error'
                : 'warning'
            }
            size="lg"
          >
            {STATUS_LABELS[request.status]}
          </Badge>
          <span className="text-sm text-mtu-gray-400">
            Talep #{request.id}
          </span>
        </div>

        {/* Student Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Öğrenci Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Ad Soyad</p>
                <p className="text-white">{request.studentName || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Hash className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Öğrenci No</p>
                <p className="text-white">{request.studentNumber || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">E-posta</p>
                <p className="text-white">{request.studentEmail || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Bölüm</p>
                <p className="text-white">{request.departmentName || '-'}</p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Device Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Cihaz Değişikliği</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <p className="text-xs text-mtu-gray-400 mb-1">Eski Cihaz</p>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-mtu-gray-500" />
                <code className="text-mtu-gray-400">
                  ...{request.oldDeviceHashSuffix || 'yok'}
                </code>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
              <p className="text-xs text-mtu-gray-400 mb-1">Yeni Cihaz</p>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-mtu-turquoise-400" />
                <code className="text-mtu-turquoise-400">
                  ...{request.newDeviceHashSuffix}
                </code>
              </div>
              {request.newDeviceName && (
                <p className="text-xs text-mtu-gray-400 mt-1">
                  {request.newDeviceName}
                </p>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Reason */}
        {request.reason && (
          <GlassCard variant="light" padding="md">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-mtu-turquoise-400" />
              <h4 className="text-white font-medium">Talep Gerekçesi</h4>
            </div>
            <p className="text-mtu-gray-300">{request.reason}</p>
          </GlassCard>
        )}

        {/* Meta Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Talep Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Talep Tarihi</p>
                <p className="text-white">{formatDate(request.requestedAt)}</p>
              </div>
            </div>
            {request.requestedFromIp && (
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">IP Adresi</p>
                  <p className="text-white">{request.requestedFromIp}</p>
                </div>
              </div>
            )}
            {request.processedAt && (
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">İşlem Tarihi</p>
                  <p className="text-white">{formatDate(request.processedAt)}</p>
                  {request.processedByName && (
                    <p className="text-xs text-mtu-gray-500">
                      İşleyen: {request.processedByName}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button variant="outline" onClick={onClose} className="border-white/20">
            Kapat
          </Button>
          {isPending && (
            <>
              <Button
                variant="outline"
                onClick={onReject}
                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reddet
              </Button>
              <Button variant="primary" onClick={onApprove}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Onayla
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
