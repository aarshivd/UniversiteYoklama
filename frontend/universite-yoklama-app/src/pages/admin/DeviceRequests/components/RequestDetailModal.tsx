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
import { STATUS_LABELS } from '../types';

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
          <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            Talep #{request.id}
          </span>
        </div>

        {/* Student Info */}
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <User className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">Öğrenci Bilgileri</h4>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Ad Soyad</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentName || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Hash className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Öğrenci No</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentNumber || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">E-posta</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentEmail || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.departmentName || '-'}</p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Device Info */}
        <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
              <Smartphone className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">Cihaz Değişikliği</h4>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">Eski Cihaz</p>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <code className="text-mtu-gray-500 dark:text-mtu-gray-400">
                  ...{request.oldDeviceHashSuffix || 'yok'}
                </code>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1">Yeni Cihaz</p>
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
          <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
                <FileText className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">Talep Gerekçesi</h4>
            </div>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300">{request.reason}</p>
          </GlassCard>
        )}

        {/* Meta Info */}
        <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
              <Clock className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">Talep Bilgileri</h4>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Talep Tarihi</p>
                <p className="text-mtu-navy-900 dark:text-white">{formatDate(request.requestedAt)}</p>
              </div>
            </div>
            {request.requestedFromIp && (
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">IP Adresi</p>
                  <p className="text-mtu-navy-900 dark:text-white">{request.requestedFromIp}</p>
                </div>
              </div>
            )}
            {request.processedAt && (
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">İşlem Tarihi</p>
                  <p className="text-mtu-navy-900 dark:text-white">{formatDate(request.processedAt)}</p>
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
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          {isPending && (
            <>
              <Button
                variant="danger"
                onClick={onReject}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reddet
              </Button>
              <Button variant="success" onClick={onApprove}>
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
