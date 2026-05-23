'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Smartphone,
  User,
  Mail,
  Hash,
  Building2,
  Clock,
  FileText,
  Globe,
  Paperclip,
  Eye,
  Download,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { useTranslation } from '@/hooks/useTranslation';
import { devicesApi } from '@/services/api';
import { fileUploadApi } from '@/services/api/fileUploadApi';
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
  const { t } = useTranslation();

  const { data: fullDetail } = useQuery({
    queryKey: ['device-request-detail', request.id],
    queryFn: () => devicesApi.admin.getRequestById(request.id),
    staleTime: 30000,
  });

  const files = fullDetail?.files ?? [];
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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFileOpen = async (fileId: number, originalFileName: string, contentType: string) => {
    const isPreviewable = contentType.startsWith('image/') || contentType === 'application/pdf';
    try {
      const blob = await fileUploadApi.downloadDeviceChangeFile(fileId);
      if (blob.type === 'application/json' || blob.type === 'application/problem+json' || blob.size < 50) {
        console.error('[DeviceChangeDetail] Dosya indirme başarısız');
        alert(t('admin.fileDownloadFailed'));
        return;
      }
      const url = URL.createObjectURL(blob);
      if (isPreviewable) {
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = originalFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('[DeviceChangeDetail] Dosya açılırken hata:', err);
      alert(t('admin.fileOpenError'));
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('admin.requestDetails')}
      size="lg"
    >
      <div className="space-y-6">
        {}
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
            {t(STATUS_LABELS[request.status])}
          </Badge>
          <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('admin.requestNumber', { id: request.id })}
          </span>
        </div>

        {}
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <User className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">{t('admin.studentInfo')}</h4>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.nameSurname')}</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentName || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Hash className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.studentNo')}</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentNumber || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.email')}</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.studentEmail || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.departmentLbl')}</p>
                <p className="text-mtu-navy-900 dark:text-white">{request.departmentName || '-'}</p>
              </div>
            </div>
          </div>
        </GlassCard>

        {}
        <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
              <Smartphone className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">{t('admin.currentDevice')}</h4>
          </div>
          <div className="p-3 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <span className="text-mtu-navy-900 dark:text-white font-medium">
                {request.oldDeviceName ?? (
                  request.oldDeviceHashSuffix
                    ? `…${request.oldDeviceHashSuffix}`
                    : t('admin.deviceUnknown')
                )}
              </span>
            </div>
            {request.oldDeviceLastSeenAt && (
              <p className="text-[11px] text-mtu-gray-500 mt-1.5">
                {t('admin.lastSeen')}: {formatDate(request.oldDeviceLastSeenAt)}
              </p>
            )}
            {request.oldDevicePlatform && (
              <p className="text-[11px] text-mtu-gray-500 mt-1 font-medium">
                {request.oldDevicePlatform === 'Web' && 'Masaüstü Tarayıcı'}
                {request.oldDevicePlatform === 'MobileWeb' && 'Mobil Tarayıcı'}
                {request.oldDevicePlatform === 'Mobile' && 'Mobil Uygulama'}
              </p>
            )}
          </div>
        </GlassCard>

        {}
        {request.reason && (
          <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
                <FileText className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">{t('admin.requestReason')}</h4>
            </div>
            <p className="text-mtu-gray-600 dark:text-mtu-gray-300">{request.reason}</p>
          </GlassCard>
        )}

        {}
        {files.length > 0 && (
          <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
                <Paperclip className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">
                {t('admin.attachments')} ({files.length})
              </h4>
            </div>
            <div className="space-y-2">
              {files.map((file) => {
                const isPreviewable = file.contentType.startsWith('image/') || file.contentType === 'application/pdf';
                return (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-900/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate">
                          {file.originalFileName}
                        </p>
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                          {formatFileSize(file.fileSize)} • {formatDate(file.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleFileOpen(file.id, file.originalFileName, file.contentType)}
                      className="shrink-0 text-mtu-turquoise-600 hover:text-mtu-turquoise-700 dark:text-mtu-turquoise-400"
                    >
                      {isPreviewable ? <Eye className="w-4 h-4 mr-1.5" /> : <Download className="w-4 h-4 mr-1.5" />}
                      {isPreviewable ? t('admin.view') : t('admin.download')}
                    </Button>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        )}

        {}
        <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
              <Clock className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
            </div>
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">{t('admin.requestInfo')}</h4>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.requestDateLbl')}</p>
                <p className="text-mtu-navy-900 dark:text-white">{formatDate(request.requestedAt)}</p>
              </div>
            </div>
            {request.requestedFromIp && (
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.ipAddress')}</p>
                  <p className="text-mtu-navy-900 dark:text-white">{request.requestedFromIp}</p>
                </div>
              </div>
            )}
            {request.processedAt && (
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.processDate')}</p>
                  <p className="text-mtu-navy-900 dark:text-white">{formatDate(request.processedAt)}</p>
                  {request.processedByName && (
                    <p className="text-xs text-mtu-gray-500">
                      {t('admin.processedBy', { name: request.processedByName })}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          {isPending && (
            <>
              <Button variant="danger" onClick={onReject}>
                {t('admin.reject')}
              </Button>
              <Button variant="success" onClick={onApprove}>
                {t('admin.approve')}
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

